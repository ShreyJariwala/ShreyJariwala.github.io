# Site structure

How the pages connect after the redesign. Plan: [`docs/plan/`](../docs/plan/README.md).

```mermaid
flowchart TD
    home([Homepage])

    subgraph homepage["Homepage, top to bottom"]
        scene[Opening scene]
        shelf[Tools]
        lead[Three lead stories]
        more[Supporting stories]
        rest[More work]
        cv[Experience and skills]
        contact[Contact]
        scene --> shelf --> lead --> more --> rest --> cv --> contact
    end

    subgraph tools["Tools: each has its own folder"]
        kindling[Kindling]
        flight[Flight Companion preview]
        lab[Tiny Lab demo]
    end

    subgraph stories["Stories: /work/id/"]
        story[Story with a moving route]
    end

    home --> scene
    shelf --> kindling
    shelf --> flight
    shelf --> lab
    lead --> story
    more --> story
    story <--> |Related| tools
    story --> |Something similar?| contact
    cv --> resume[Résumé]
    contact --> form[[Form service]]
    contact --> booking[[Booking page]]

    data[(Catalogue)] -.-> homepage
    data -.-> tools
    data -.-> stories

    classDef ok fill:#1a7f4b,color:#fff,stroke:none
    classDef warn fill:#b9770e,color:#fff,stroke:none
    classDef neutral fill:#5b6472,color:#fff,stroke:none
    class kindling ok
    class flight,lab,form,booking warn
    class data neutral
```

Green is live now. Amber still needs work or a value from the owner. Dashed lines show where pages get their content.
