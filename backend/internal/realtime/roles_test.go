package realtime

import (
	"sync"
	"testing"
)

func TestAssignRoles(t *testing.T) {
	// Test basic functionality (no duplicates)
	for i := 0; i < 100; i++ {
		roles := AssignRoles()
		if roles.Player1.Name == "" || roles.Player2.Name == "" {
			t.Errorf("Assigned role name is empty")
		}
		if roles.Player1.Name == roles.Player2.Name {
			t.Errorf("Duplicate role assigned: %s", roles.Player1.Name)
		}
		if len(roles.Player1.RoastTraits) < 5 || len(roles.Player2.RoastTraits) < 5 {
			t.Errorf("Roles should have at least 5 roast traits, got %d and %d", len(roles.Player1.RoastTraits), len(roles.Player2.RoastTraits))
		}
	}
}

func TestAssignRolesConcurrency(t *testing.T) {
	// Test concurrency safety
	var wg sync.WaitGroup
	numGoroutines := 50
	iterations := 100

	for g := 0; g < numGoroutines; g++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for i := 0; i < iterations; i++ {
				roles := AssignRoles()
				if roles.Player1.Name == roles.Player2.Name {
					t.Errorf("Duplicate role assigned in concurrent execution: %s", roles.Player1.Name)
				}
			}
		}()
	}
	wg.Wait()
}
