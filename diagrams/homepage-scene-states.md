# Homepage scene states

The opening scene described in [`docs/plan/04-homepage.md`](../docs/plan/04-homepage.md).

```mermaid
stateDiagram-v2
    [*] --> Mess
    Mess --> Hint: scene comes into view
    Mess --> ByHand: visitor files a clear row
    Hint --> ByHand: visitor files a clear row
    Hint --> Release: three seconds with no press
    ByHand --> ByHand: second clear row filed
    ByHand --> Release: third clear row filed
    Release --> ThreeWait: every clear row filed
    ThreeWait --> OthersDecide: visitor chooses a column
    OthersDecide --> Settled: two others choose theirs
    Settled --> Mess: Start over

    note right of Hint
        One row files itself, once.
        Skipped with reduced motion.
    end note
    note right of Release
        Under two seconds.
        Instant with reduced motion.
    end note
    note right of ThreeWait
        Nothing moves until the visitor decides.
    end note
```

- The hint row doesn't count towards the visitor's three.
- Pressing an unclear row early moves it to its waiting place. The scene stays in the same state.
- Any press cancels the self-starting release, including a press on an unclear row.
- "Start over" doesn't replay the hint or the self-starting release.
