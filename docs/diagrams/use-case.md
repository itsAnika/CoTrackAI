# Use-case diagram: coTrack AI

Part of the [SRS](../SRS.md) (§5). GitHub draws the diagram below automatically; in VS Code open this file and press **Ctrl+Shift+V** to preview it.

**How to read it**
- The **actors** stand outside the system box: the **User** (a person) and the **ML service** (another system that returns the forecast).
- Each rounded box inside the system is one **use case** (one goal the user can reach). A solid line means the actor takes part in it.
- A dashed arrow marked **«include»** means one use case always uses another: logging an activity always calculates its emission.
- **Green** use cases work today with the real backend; **dashed purple** ones are previews that get their real data in Weeks 4–6.

```mermaid
flowchart LR
  user(["👤 User<br/>(visitor / registered user)"])
  ml(["⚙️ ML service<br/>(system actor)"])

  subgraph sys["coTrack AI system"]
    direction TB
    UC01(["UC-01 Register"])
    UC02(["UC-02 Log in"])
    UC03(["UC-03 Set up profile"])
    UC04(["UC-04 Set monthly goal"])
    UC05(["UC-05 Log an activity<br/>(transport / electricity / food)"])
    UC06(["UC-06 View dashboard"])
    UC07(["UC-07 View AI insights<br/>(forecast, anomalies, tips)"])
    UC08(["UC-08 Run a what-if simulation"])
    UC09(["UC-09 Complete a recommended action"])
    UC10(["UC-10 Download monthly report"])
    CALC(["Calculate kg CO₂e<br/>quantity × emission factor"])
    FC(["Forecast next week"])
  end

  user --- UC01
  user --- UC02
  user --- UC03
  user --- UC04
  user --- UC05
  user --- UC06
  user --- UC07
  user --- UC08
  user --- UC09
  user --- UC10

  UC05 -. "«include»" .-> CALC
  UC08 -. "«include»" .-> CALC
  UC07 -. "«include»" .-> FC
  FC --- ml

  classDef built fill:#e6f2ea,stroke:#2f6b46,color:#1b3a27
  classDef planned fill:#f1ecfb,stroke:#7a5bb5,color:#3b2a63,stroke-dasharray:5 4
  classDef helper fill:#ffffff,stroke:#8a8a8a,color:#333333
  class UC01,UC02,UC03,UC04,UC05,UC06 built
  class UC07,UC08,UC09,UC10,FC planned
  class CALC helper
```

## Use cases at a glance

| ID | Use case | Actor(s) | Page(s) | Status |
|---|---|---|---|---|
| UC-01 | Register | User (visitor) | `/register` | Built |
| UC-02 | Log in | User | `/login` | Built |
| UC-03 | Set up profile | User | `/profile` | Built |
| UC-04 | Set monthly goal | User | `/goal` | Built |
| UC-05 | Log an activity | User | `/transport`, `/electricity`, `/food`, `/history` | Built |
| UC-06 | View dashboard | User | `/dashboard` | Built |
| UC-07 | View AI insights | User, ML service | `/insights`, `/forecast`, `/anomalies`, `/recommendations` | Preview |
| UC-08 | Run a what-if simulation | User | `/what-if` | Preview |
| UC-09 | Complete a recommended action | User | `/recommendations` | Preview |
| UC-10 | Download monthly report | User | `/report` | Preview |

The step-by-step description of each use case (main flow, alternative flows, pre- and postconditions) is in [SRS §5](../SRS.md#5-use-cases).

**Why the ML service only touches "Forecast next week":** the browser never talks to the ML service. The Express server sends the user's weekly totals to it and gets back one prediction. Anomalies and recommendations are simple rules inside the server, not ML (Playbook §7).
