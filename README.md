# rhy

**Anonymous Real-time Roast Application**
*A minimal viable architecture for real-time, scalable anonymous chat rooms.*

---

## 🏗 High-Level Architecture

The system is designed around a **split-stack architecture**: a synchronous REST path for stateless operations (auth, user data) and an asynchronous WebSocket path for stateful, real-time interactions.

```mermaid
%%{init: {"theme": "dark", "themeVariables": { "fontFamily": "Fira Mono, Menlo, monospace", "fontSize": "16px", "primaryColor": "#23272e", "primaryTextColor": "#eee", "primaryBorderColor": "#48505b", "lineColor": "#5bd1ff", "edgeLabelBackground":"#1e222a", "tertiaryColor": "#23272e", "secondaryColor": "#282c36", "secondaryTextColor": "#c8e1ff" }}}%%
flowchart TD
    %% --- User Layer ---
    subgraph ClientLayer[Client Layer]
        WebFrontend[Web Frontend\nNext.js]
    end

    %% --- Gateway Layer ---
    subgraph GatewayLayer[API Gateway / Load Balancer]
        APIGateway[API Gateway\nTLS • Rate Limit • Auth]
    end

    %% --- Service Layer ---
    subgraph Services[Backend Services Go]
        REST[REST API Service]
        WS[WebSocket Servers\nStateless Pool]
        Workers[Async Workers]
    end

    %% --- Storage Layer ---
    subgraph DataLayer[Persistence & State]
        Redis[(Redis: Hot State)]
        Postgres[(Postgres: Durable)]
    end

    %% Synchronous connections
    WebFrontend -->|HTTPS| APIGateway
    APIGateway -->|REST Routes| REST
    REST -->|Read/Write User Data| Postgres
    Workers -->|Async Write Updates| Postgres

    %% Asynchronous connections
    WebFrontend -.->|WSS Connection| APIGateway
    APIGateway -.->|Upgrade Request| WS
    WS -.->|Pub/Sub & Room State| Redis
    WS -.->|Trigger Events| Workers
    Workers -.->|Read Temp State| Redis

    %% Styling
    classDef clientStyle fill:#363b47,stroke:#8be9fd,stroke-width:2px,color:#fff,font-family:Fira Mono,Menlo,monospace,font-size:16px;
    classDef gatewayStyle fill:#21222c,stroke:#50fa7b,stroke-width:2px,color:#f1faee,font-family:Fira Mono,Menlo,monospace;
    classDef goStyle fill:#19323c,stroke:#bd93f9,stroke-width:2px,color:#fff,font-family:Fira Mono,Menlo,monospace;
    classDef dbStyle fill:#23272e,stroke:#f1fa8c,stroke-width:2px,color:#fae29a,font-family:Fira Mono,Menlo,monospace;

    class WebFrontend clientStyle;
    class APIGateway gatewayStyle;
    class REST,WS,Workers goStyle;
    class Redis,Postgres dbStyle;
```


## Architecture Overview

This application enables anonymous users to join chat rooms and communicate in real-time with features like matchmaking, rate limiting, and content moderation.

## System Flow

### 1. Client Layer
- **Web Frontend (Next.js)**: Users access the application through a modern web interface
- **Communication**: Uses HTTPS for REST API calls and WebSocket for real-time messaging

### 2. API Gateway / Load Balancer
Entry point for all client requests with:
- **TLS Termination**: Secure HTTPS connections
- **Rate Limiting**: Prevents abuse and ensures fair usage
- **Auth Token Verification**: Validates JWT tokens for authenticated sessions

Routes traffic to:
- REST API endpoints (HTTPS)
- WebSocket servers (upgrade connection)

### 3. REST API Service (Go)
Handles synchronous operations:
- **User Signup/Login**: Anonymous user creation
- **Email Verification**: Validates user emails
- **Anonymous Username Generation**: Creates unique usernames
- **Token Issuance (JWT)**: Provides authentication tokens
- **Minimal User Metadata**: Stores essential user information

**Data Storage**: Reads/writes user data to PostgreSQL

### 4. WebSocket Servers (Go) - Stateless Pool
Real-time communication layer with N replicas:
- **Handle WSS Connections**: Manages persistent WebSocket connections
- **Basic Matchmaking (Embedded)**: Pairs users into chat rooms
- **Room Lifecycle Management**: Creates, monitors, and closes rooms
- **Message Fan-out**: Broadcasts messages to room participants
- **Enforce Rate Limits**: Prevents message spam
- **Basic Keyword Filter**: Blocks inappropriate content

**State Management**:
- **PULL**: Retrieves queues and room updates from Redis
- **PUSH**: Broadcasts room state changes via Redis Pub/Sub
- **Primary State Store**: Redis (not PostgreSQL)

### 5. Redis (Hot State Store) - Source of Truth for Live State
In-memory data store containing:
- **Matchmaking Queues**: Users waiting to be paired
- **Active Rooms & State**: Live room information
- **Connected Sessions**: Active WebSocket connections
- **Rate Limits**: Per-user message throttling
- **Viewer Counts**: Real-time room statistics

**Performance Note**: PostgreSQL is NEVER queried in the hot WebSocket path

### 6. PostgreSQL (Durable Storage)
Persistent database storing:
- **Users & Hashed Emails**: Account information
- **Rankings**: User reputation/scores
- **Match Results**: Historical chat data
- **Abuse Flags**: Moderation records

**Write Pattern**: Receives async writes from background workers

### 7. Async Workers (Go)
Background job processors handling:
- **Vote Aggregation**: Compiles user votes/reactions
- **Rank Updates**: Calculates user rankings
- **Abuse Flag Processing**: Reviews reported content
- **Async Moderation Actions**: Takes action on flagged users

**Triggers**: Activated by lightweight events/jobs (via message queue or polling)
**Storage**: Reads temporary state from Redis, writes permanent records to PostgreSQL

## Data Flow Patterns

### Synchronous Flow (Solid Blue Arrows)
- Client → API Gateway → REST API → PostgreSQL
- Used for: User registration, login, profile updates

### Asynchronous Flow (Dashed Orange Arrows)
- WebSocket Servers ↔ Redis (real-time state)
- Redis → Async Workers → PostgreSQL (background processing)
- Used for: Live messaging, matchmaking, analytics

## Key Design Principles

1. **Stateless WebSocket Servers**: Any replica can handle any connection (horizontally scalable)
2. **Redis as Primary Live Store**: Sub-millisecond access for real-time features
3. **PostgreSQL Never in Hot Path**: Prevents database bottlenecks during high traffic
4. **Embedded Matchmaking**: Simple pairing logic runs within WebSocket servers
5. **Async Background Processing**: Heavy computations don't block real-time messaging
6. **Minimal User Metadata**: Fast anonymous onboarding

## Technology Stack

- **Frontend**: Next.js
- **Backend Services**: Go (REST API, WebSocket Servers, Async Workers)
- **Real-time State**: Redis (Pub/Sub, Data Structures)
- **Persistent Storage**: PostgreSQL
- **Transport**: HTTPS, WebSocket (WSS)
- **Authentication**: JWT tokens

## Scalability & Performance

- **WebSocket Servers**: Scale horizontally by adding replicas to the stateless pool
- **Redis**: Single source of truth eliminates state synchronization complexity
- **Background Workers**: Process non-critical tasks asynchronously
- **Rate Limiting**: Applied at both API Gateway and WebSocket layers
- **Content Moderation**: Basic filtering in real-time, detailed analysis async

## Security Features

- TLS/HTTPS encryption
- JWT-based authentication
- Rate limiting at multiple layers
- Keyword filtering for content safety
- Abuse flagging and moderation system



# start the work with the bots and juding llms 
# NOTE

## KEYS in production is dangerous. user/handler.go uses rdb.Keys(ctx, "battle:*:info"). This blocks Redis for every GET /api/battles/live call. Out of scope for this PR, but flagged for a follow-up


# BUGS/NEXTSTEP
- Websocket connection opening from the very start, causing resources - harshit
- Fix the smtp thing - harshit
- auth problem, not able to upgrade to ws once reopened the app, might be taking the dead token for auth - harshit
- Create back buttons on all critical pages and back press should take the user to the previous battle screen that has ended - Harshit
- previous chat data is not retaining - Rajdev - done
- KEYS in production is dangerous. user/handler.go uses rdb.Keys(ctx, "battle:*:info"). This blocks Redis for every GET / api/battles/live call. Out of scope for this PR, but flagged for a follow-up. - Rajdev -- done(need to check after harshit)
- Addition of the bots to cope up with the cold start - Rajdev
- bulletproof the matchmaking logic -- later - rajdev
- No screen to show the winner at the end of the battle - yuvraj
- No user dashboard to show its data - yuvraj
- Users Name to show in the chat room and not the uuid - yuvraj
- battle Card design before matchmaking is window - yuvraj

