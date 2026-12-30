# payment-unknown-outcome

A payment service asks a card network to charge a card. Sometimes no reply comes back. Which ways of handling that charge the customer twice, even though every request from the shop already carries an idempotency key?

All data is generated. No real card, bank or payment provider is involved. The network, the payment service and the shop are separate Node.js processes on one machine. The network and the service keep their records in separate tables of PostgreSQL 19.

The shop sends the same key when it repeats a request. It lets the customer pay again, with a new key, only after the service has answered "failed".

## Experiment 1: no reply

The service waits 200 ms for the network. 2% of the messages to the network are held for 250 to 750 ms before the network handles them. 1% of the replies are lost. Inquiries and cancellations travel the same way.

| design | when no reply came |
| --- | --- |
| `say-failed` | answer "failed" |
| `ask-then-fail` | ask the network about the number; "not found" means failed |
| `wait-ask-then-fail` | the same, after waiting another 200 ms |
| `cancel`, network forgets | cancel the number; the network ignores a cancellation for a number it has not seen |
| `cancel`, network remembers | cancel the number; the network records it and refuses the number if it arrives later |
| `send-again-same-number` | send the charge again with the same number until a reply comes |

## Experiment 2: the service is killed

The payment service is killed with SIGKILL 100 to 300 ms after it starts, again and again. The network is healthy.

| design | what is written, and when |
| --- | --- |
| `record-after` | the key is recorded after the network answered |
| `record-before-new-number` | the key is recorded first, but each attempt gets a new number for the network |
| `record-before-same-number` | the key and the number for the network are recorded first, and the number is reused |

## Acceptance criteria (written after a short local check of the scripts, before any run on GitHub Actions)

- A design is said to charge customers twice only if it happened in all 5 runs.
- It is said not to only if the count is 0 in all 5 runs. This means "not seen here", backed by the reasoning about each step, not a proof.
- Counts depend on the delays chosen above. They are reported with those conditions and never as a rate seen in real payments.

## First run, and a fault in our own code

In run 52733422745, `record-before-same-number` still charged 14 orders twice in one of the 5 runs, so it failed the criteria above. The raw results are kept in `results/52733422745`.

The service read the saved number before writing its own. When a killed process left a write waiting in the database, the next process saw no row, wrote nothing because the row then appeared, and went on with the number it had just made instead of the saved one. A later process used the saved one. The service now reads the number back after the write.

`stalled-write.mjs` provokes this order of events. Locally, 20 rounds with the old code charged twice in 12, and 20 rounds with the new code in none. The run itself did not log each step, so this is the cause we could reproduce, not one we observed in that run.

The criteria and the conditions stayed the same for the next run, 52734177388. It met them: 0 orders charged twice in all 5 runs for `record-before-same-number`, `send-again-same-number` and `cancel` with a network that remembers. Every other design charged customers twice in all 5 runs. The totals are in `results/52734177388/summary.md`.

## Run

```bash
docker run -d --name pay-lab-pg -e POSTGRES_HOST_AUTH_METHOD=trust -p 127.0.0.1:55434:5432 postgres:19-alpine
npm ci
node run.mjs --only replies   # or crash
```

## What this does not show

- The delays are much shorter than real ones and the share of missing replies is made up. Real services wait tens of seconds.
- It is not a speed benchmark.
- The databases stay up. Nothing here says what happens when they fail.
- Whether a real network refuses a repeated or cancelled number has to be read in its documentation.
