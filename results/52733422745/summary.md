# Totals of all runs

## replies

| design | runs | orders | paidAgain | ordersChargedTwice | paidButNotCharged | onStatementButNotPaidHere | stillUnknown | charged twice, each run |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| say-failed | 5 | 100,000 | 3,140 | 3,140 | 0 | 3,232 | 0 | 619, 555, 592, 768, 606 |
| ask-then-fail | 5 | 100,000 | 1,964 | 1,964 | 0 | 1,993 | 0 | 396, 390, 403, 367, 408 |
| wait-ask-then-fail | 5 | 100,000 | 1,288 | 1,288 | 0 | 1,305 | 0 | 261, 262, 272, 232, 261 |
| cancel, network forgets unknown numbers | 5 | 100,000 | 3,094 | 1,974 | 0 | 2,020 | 0 | 388, 379, 407, 398, 402 |
| cancel, network remembers unknown numbers | 5 | 100,000 | 3,120 | 0 | 0 | 0 | 0 | 0, 0, 0, 0, 0 |
| send-again-same-number | 5 | 100,000 | 0 | 0 | 0 | 0 | 0 | 0, 0, 0, 0, 0 |

## crash

| design | runs | killed | orders | ordersChargedTwice | paidButNotCharged | onStatementButNotPaidHere | stillUnknown | charged twice, each run |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| record-after | 5 | 500 | 62,418 | 7,302 | 0 | 7,631 | 0 | 1147, 1684, 1678, 1503, 1290 |
| record-before-new-number | 5 | 500 | 54,830 | 6,529 | 0 | 6,788 | 0 | 925, 1557, 1549, 1394, 1104 |
| record-before-same-number | 5 | 500 | 56,156 | 14 | 0 | 14 | 0 | 14, 0, 0, 0, 0 |

Machines: AMD EPYC 9V74 80-Core Processor, 4 cores, Node.js v22.23.5, PostgreSQL 19.0; Intel(R) Xeon(R) 6975P-C, 4 cores, Node.js v22.23.5, PostgreSQL 19.0; Intel(R) Xeon(R) 6973P-C, 4 cores, Node.js v22.23.5, PostgreSQL 19.0; AMD EPYC 7763 64-Core Processor, 4 cores, Node.js v22.23.5, PostgreSQL 19.0; AMD EPYC 9V45 96-Core Processor, 4 cores, Node.js v22.23.5, PostgreSQL 19.0; INTEL(R) XEON(R) PLATINUM 8573C, 4 cores, Node.js v22.23.5, PostgreSQL 19.0
