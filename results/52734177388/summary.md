# Totals of all runs

## replies

| design | runs | orders | paidAgain | ordersChargedTwice | paidButNotCharged | onStatementButNotPaidHere | stillUnknown | charged twice, each run |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| say-failed | 5 | 100,000 | 2,967 | 2,967 | 0 | 3,067 | 0 | 611, 560, 588, 605, 603 |
| ask-then-fail | 5 | 100,000 | 1,970 | 1,970 | 0 | 2,007 | 0 | 389, 384, 400, 397, 400 |
| wait-ask-then-fail | 5 | 100,000 | 1,301 | 1,301 | 0 | 1,320 | 0 | 263, 256, 277, 258, 247 |
| cancel, network forgets unknown numbers | 5 | 100,000 | 2,986 | 1,958 | 0 | 2,010 | 0 | 373, 379, 398, 404, 404 |
| cancel, network remembers unknown numbers | 5 | 100,000 | 2,972 | 0 | 0 | 0 | 0 | 0, 0, 0, 0, 0 |
| send-again-same-number | 5 | 100,000 | 0 | 0 | 0 | 0 | 0 | 0, 0, 0, 0, 0 |

## crash

| design | runs | killed | orders | ordersChargedTwice | paidButNotCharged | onStatementButNotPaidHere | stillUnknown | charged twice, each run |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| record-after | 5 | 500 | 63,653 | 7,440 | 0 | 7,528 | 0 | 1449, 1604, 1346, 1341, 1700 |
| record-before-new-number | 5 | 500 | 55,159 | 6,546 | 0 | 6,666 | 0 | 1093, 1486, 1220, 1207, 1540 |
| record-before-same-number | 5 | 500 | 49,663 | 0 | 0 | 0 | 0 | 0, 0, 0, 0, 0 |

Machines: AMD EPYC 9V74 80-Core Processor, 4 cores, Node.js v22.23.5, PostgreSQL 19.0; Intel(R) Xeon(R) 6975P-C, 4 cores, Node.js v22.23.5, PostgreSQL 19.0; INTEL(R) XEON(R) PLATINUM 8573C, 4 cores, Node.js v22.23.5, PostgreSQL 19.0; AMD EPYC 7763 64-Core Processor, 4 cores, Node.js v22.23.5, PostgreSQL 19.0
