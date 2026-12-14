# Honda Activa 4G (BS-IV, carbureted): rough idle and slow restart after side-stand rest

Odometer: 177,210 km. Work top to bottom, cheapest and most likely check first.
Stop at the first step that fixes the problem.

```mermaid
flowchart TD
    start([Idle stalls / slow restart after sitting]) --> s1[Step 1: Replace spark plug, check plug cap and HT wire]
    s1 --> d1{Idle and restart fixed?}
    d1 -->|Yes| done1([Done: plug was worn])
    d1 -->|No| s2[Step 2: Replace air filter, use fresh petrol]
    s2 --> d2{Fixed?}
    d2 -->|Yes| done2([Done: filter or stale fuel])
    d2 -->|No| s3[Step 3: Spray carb cleaner around intake manifold and carb joint with engine idling]
    s3 --> d3{RPM changes when sprayed?}
    d3 -->|Yes| f3[Replace cracked intake manifold or O-ring]
    f3 --> done3([Done: air leak])
    d3 -->|No| s4[Step 4: Check auto bystarter connector and resistance with multimeter]
    s4 --> d4{Bystarter faulty?}
    d4 -->|Yes| f4[Replace auto bystarter]
    f4 --> done4([Done: choke fault])
    d4 -->|No| s5[Step 5: Remove and deep-clean carb: pilot jet, float bowl, passages]
    s5 --> s5b[Replace float needle valve and O-rings, reset idle screw]
    s5b --> d5{Fixed?}
    d5 -->|Yes| done5([Done: dirty carb])
    d5 -->|No| s6[Step 6: Check petcock vacuum diaphragm, fuel filter and tank for rust]
    s6 --> d6{Fuel flow weak or dirty?}
    d6 -->|Yes| f6[Replace petcock or filter, clean tank]
    f6 --> done6([Done: fuel supply])
    d6 -->|No| s7[Step 7: Check valve clearance]
    s7 --> s8[Step 8: Compression test]
    s8 --> d8{Compression low?}
    d8 -->|Yes| f8[Engine overhaul: rings, valves, head]
    d8 -->|No| mech[Take to Honda mechanic for full diagnosis]

    classDef ok fill:#1a7f4b,color:#fff,stroke:none
    classDef warn fill:#b9770e,color:#fff,stroke:none
    classDef err fill:#b3261e,color:#fff,stroke:none
    classDef neutral fill:#5b6472,color:#fff,stroke:none

    class done1,done2,done3,done4,done5,done6 ok
    class s1,s2,s3,s4,s5,s5b,s6,s7,s8 warn
    class f8,mech err
    class f3,f4,f6 neutral
```

## Notes

- Steps 1 and 2 cost little and take about 15 minutes, so do them first.
- Step 5 (the carb clean) fixes most cases of both symptoms together.
- Steps 7 and 8 matter most at this mileage if everything above is clean.
- Which part fails or when matters: if the engine only struggles when hot,
  suspect fuel evaporation or the choke; if only when cold, suspect the bystarter.
