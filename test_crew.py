#!/usr/bin/env python3
"""Test script to verify CrewAI setup works correctly"""

import sys
import os

# Add server directory to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'server'))

from crew_runner import create_crew_runner

def test_crew():
    """Test that CrewAI agents can be initialized and run"""
    print("🚀 Testing CrewAI Blackjack Simulation...")
    print("=" * 60)
    
    # Create crew runner
    runner = create_crew_runner()
    
    # Create agents
    print("\n📋 Creating agents...")
    agents = runner.create_agents()
    print(f"✓ Created {len(agents)} agents: {list(agents.keys())}")
    
    # Create tasks
    print("\n📝 Creating tasks...")
    tasks = runner.create_tasks()
    print(f"✓ Created {len(tasks)} tasks")
    
    # Run simulation (1 round for testing)
    print("\n🎮 Running simulation...")
    print("-" * 60)
    result = runner.run_simulation(num_rounds=1)
    print("-" * 60)
    
    print(f"\n✅ Simulation completed!")
    print(f"Status: {result['status']}")
    print(f"Agents used: {result['agents']}")
    print(f"Tasks completed: {result['tasks_completed']}")
    
    return result

if __name__ == "__main__":
    try:
        test_crew()
        print("\n🎉 All tests passed!")
    except Exception as e:
        print(f"\n❌ Error: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
