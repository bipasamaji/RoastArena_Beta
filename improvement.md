# Future Scalability & Reliability Improvements

## Matchmaking Scalability
- Current matchmaking uses O(n²) greedy scan.
- Fine for small/medium queues, but will become expensive at high concurrency.
- Future improvement:
  - Bucket users by ELO ranges
  - Use Redis sorted sets or interval trees
  - Region/latency partitioned queues
  - Distributed matchmaking workers

## Presence / Online User Reliability
- `online:users` can become stale if websocket server crashes.
- Future improvement:
  - Heartbeat-based presence system
  - Per-user TTL leases
  - Auto-expiring online state
  - Periodic stale-session sweeper

## Match Publish Reliability
- Queue removal + match publish is not fully atomic.
- Rare crash window exists:
  - users removed from queue
  - match event not published
- Future improvement:
  - Redis Streams
  - Kafka / durable event bus
  - Transactional outbox pattern

## Queue Distribution
- Single global queue currently.
- Future improvement:
  - Regional queues
  - Skill brackets
  - Latency-aware matchmaking
  - Queue sharding

## Matchmaking Quality
- Current algorithm is greedy closest-ELO match.
- Future improvement:
  - Dynamic skill confidence
  - Smurf detection
  - Win streak balancing
  - Role-based matching
  - Team balancing logic

## Presence Scaling
- Current websocket hub is single-node oriented.
- Future improvement:
  - Multi-node websocket clusters
  - Sticky sessions
  - Shared distributed presence layer

## Redis Reliability
- Redis currently acts as:
  - queue
  - pub/sub
  - temporary presence state
- Future improvement:
  - Redis Sentinel / Cluster
  - Persistence tuning
  - Backpressure handling
  - Dead-letter event queues

## Observability
- Need better production visibility at scale.
- Future improvement:
  - Metrics (Prometheus)
  - Distributed tracing
  - Queue wait analytics
  - Match quality analytics
  - Structured logging

## Abuse / Fairness Protection
- Future improvement:
  - Queue spam protection
  - Reconnect abuse prevention
  - AFK / dodge penalties
  - Rate limiting

## Database Scaling
- Current batch ELO fetch is efficient for now.
- Future improvement:
  - Read replicas
  - Redis ELO cache with invalidation
  - Async archival pipelines
  - Partitioned battle history tables