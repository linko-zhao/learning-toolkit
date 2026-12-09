# 02B: Backpressure and Bounded Queues

Lesson 02A followed a request through three places where it can wait. This lesson asks the next question: when arrivals keep exceeding what the service can finish, what should the system do with the work it cannot complete in time?

<a id="orientation"></a>
## The question this lesson answers

During a peak, the queue in front of a service grows, p99 latency grows with it, callers time out, and those callers retry. A team then faces three tempting moves: make the queue bigger, add consumers, or reject work. Only one of them adds capacity, and only under conditions the team must check.

By the end of this lesson you should be able to:

- explain why a bounded queue limits waiting time but not throughput;
- predict fill time, maximum waiting time, and steady-state rejection share from an arrival rate, a service rate, and a queue capacity;
- choose an admission rule for a request whose predicted wait exceeds its caller deadline.

The model is deliberately small. It is a way to reason about a queue boundary, not a performance claim about any deployed system.

<a id="mechanism"></a>
## Why a queue cannot create capacity

Let `λ` be the arrival rate in requests per second, `μ` the rate at which the service can finish requests per second, and `B` the number of requests the queue can hold. The queue is a buffer. The worker, database, or downstream dependency is the server. A queue changes when work waits; it does not change how fast work finishes.

Under sustained overload (`λ > μ`), backlog grows by `(λ − μ)` requests per second. With a bound `B`, the queue fills after roughly `B / (λ − μ)` seconds. From then on the system can accept at most `μ` requests per second, so the rest must be rejected, delayed outside the queue, or turned into retries. Accepted throughput stays at `μ`. A larger `B` only postpones the moment when the rejection becomes visible.

For a stable system, Little's law relates the average number in the system `L`, the arrival rate `λ`, and the average time in the system `W`: `L = λW`. A full queue of depth `B` in front of one worker serving at `μ` therefore implies a waiting time on the order of `B / μ`. That bound is the useful part of a bounded queue: it caps how long an accepted request can wait. It does not raise `μ`.

Three behaviors are worth separating:

- **Normal path.** When `λ ≤ μ` on average, the queue drains between bursts. Waiting time stays near the service time, and no rejection is needed. Burst absorption is the legitimate job of a queue.
- **Sustained overload.** The queue fills, waiting time reaches its cap, and the excess must be rejected at admission. The system now has an explicit overload signal instead of an unbounded latency curve. This is the behavior described in the [Handling Overload](https://sre.google/sre-book/handling-overload/) chapter.
- **Reduced capacity.** If a downstream dependency slows down, `μ` falls even when traffic is unchanged. The same queue that looked healthy at the previous service rate now fills. This is the 02A lesson repeating at a different layer: a slow dependency consumes capacity that the queue cannot restore.

The admission decision matters as much as the bound. Rejecting a new request before it is enqueued keeps accepted work fresh. Dropping the oldest queued request discards work already paid for and can break ordering assumptions. Rejecting after a long wait wastes a slot and still returns an error. For deadline-bound callers, the useful test is not "is the queue full?" but "can this request finish before its deadline?" A request that would wait longer than its remaining budget should fail fast, because its eventual result is no longer useful.

Retries complicate the picture. A rejected request that is retried becomes a new arrival while `μ` is unchanged. If a fraction of rejected requests retries, the offered attempt rate rises above `λ`, and the steady-state rejection share rises with it. The system does more work per useful result and still accepts only `μ`. Timeout and backoff policy therefore belong to the same design as the queue bound; the [timeouts, retries, and backoff with jitter](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/) guidance treats them as one budget, not three independent settings.

The tradeoff is explicit:

- larger `B`: absorbs longer bursts, but increases worst-case wait, memory, and the amount of work that may become stale;
- smaller `B`: fails fast and keeps accepted work fresh, but rejects short bursts that a modest buffer would have absorbed;
- more capacity (`μ`): the only move that raises throughput, and the only one that must be paid for with real resources.

Queue-based load leveling works when arrivals are bursty but the long-run average stays below capacity. The [Queue-Based Load Leveling](https://learn.microsoft.com/en-us/azure/architecture/patterns/queue-based-load-leveling) pattern describes that case. It does not turn sustained overload into success.

<a id="experiment"></a>
## A tabletop overload simulation

This is a paper experiment: a deterministic single-server queue model with the stated parameters. It is not a load test, and it has not been executed.

**Hypothesis.** With `λ > μ`, a bounded queue reaches a steady state in which accepted throughput equals `μ` and the excess is rejected. Queue capacity changes fill time and maximum wait, not throughput. Retries raise the rejection share without raising accepted throughput.

**Parameters.**

- `λ = 200` requests/s, `μ = 100` requests/s, `B = 50` requests, service time `10 ms`, one worker, empty queue at `t = 0`.
- Scenario `baseline`: no retries.
- Scenario `retry-once`: 50% of rejected requests are retried once, immediately.
- Scenario `large-buffer`: same as `baseline` but `B = 500`.
- Scenario `normal`: `λ = 80` requests/s, `B = 50`.

**Predictions.**

| Scenario | Fill time | Maximum queue wait | Accepted rate | Rejected share after fill |
| --- | --- | --- | --- | --- |
| normal | never fills | about 10 ms | 80/s | 0% |
| baseline | 50 / 100 = 0.5 s | 50 / 100 = 0.5 s | 100/s | 50% |
| large-buffer | 500 / 100 = 5 s | 5 s | 100/s | 50% after fill |
| retry-once | about 0.5 s | about 0.5 s | 100/s | about 62% |

For `retry-once`, let `A` be the offered attempt rate and `q` the rejection share, assuming each attempt meets the same rejection probability. Then `q = 1 − 100/A` and `A = 200 + 0.5 · 200 · q`. Substituting gives `A² − 300A + 10 000 = 0`, so `A ≈ 262` attempts/s and `q ≈ 62%`. Accepted throughput is still 100/s.

**Steps.**

1. At `t = 0` the queue is empty and the worker starts the first request.
2. Arrivals exceed completions by 100/s, so depth grows by 100 each second until it reaches `B`.
3. Once full, compute the accepted rate as `μ` and the rejected share as `1 − μ/λ`.
4. For `retry-once`, replace `λ` with the offered attempt rate and solve the steady state again.
5. Compare waiting time and rejected share across the four scenarios.

**Observation.** Pending. No queue, model, or load generator was executed for this Draft. The table contains predictions derived from the stated arithmetic, not measured values.

**Explanation.** The queue bound converts an unbounded latency problem into a bounded latency plus an explicit rejection problem. The `large-buffer` scenario makes the point sharply: throughput is unchanged, while a request can now wait five seconds. If the caller's deadline is 300 ms, every request that waits longer than that is wasted work even if it eventually succeeds. The retry scenario shows that rejected work does not disappear; it returns as additional offered load until the retry policy or the admission rule stops it.

<a id="evidence"></a>
## Evidence and its limits

This Draft separates three kinds of statement:

- **Arithmetic and design reasoning.** The fill time, wait bound, and rejection shares follow from the stated parameters and conservation of work. They are checkable by hand from the formulas in the body.
- **Pending experiment.** The tabletop simulation has not been run. Its observations remain predictions. No execution environment, command, or result is claimed.
- **Recorded references, not yet verified.** The source list records three public references with `verification: pending`. This authoring environment did not fetch them, and the `retrieved_at` value records the authoring date rather than a confirmed retrieval. No statement in this Draft is marked source-confirmed on their basis.

The sources are relevant to the design questions, not proof of any local behavior:

- [Handling Overload](https://sre.google/sre-book/handling-overload/) for client-side rejection, retry budgets, and criticality;
- [Timeouts, retries, and backoff with jitter](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/) for treating deadlines and retries as one budget;
- [Queue-Based Load Leveling](https://learn.microsoft.com/en-us/azure/architecture/patterns/queue-based-load-leveling) for the burst-absorption case where the long-run average stays below capacity.

What this Draft does **not** establish: the real arrival distribution, service-time variance, multi-worker behavior, downstream failure modes, or any production threshold. A real decision needs a load test with the actual retry policy, caller deadlines, and dependency latency, plus observation of queue depth and rejection rate in the deployed system. 02A's queueing evidence is not reused here as evidence for this lesson.

<a id="practice"></a>
## Decision drill

A service has `λ = 75` requests/s, `μ = 50` requests/s, `B = 20`, service time `20 ms`, and a caller deadline of `300 ms`.

1. How long until the queue fills?
2. What is the maximum queue wait once it is full?
3. What share of arrivals is rejected in steady state, assuming no retries?
4. Where should the admission threshold sit if the goal is to reject requests that cannot meet the deadline?

Work it out before reading the answers.

**Answers.** The queue gains 25 requests/s, so it fills in `20 / 25 = 0.8 s`. The maximum wait is `20 / 50 = 0.4 s` (400 ms), the time the single worker needs to finish the 20 queued requests at 20 ms each. With no retries the rejected share is `1 − 50/75 ≈ 33%`, and accepted throughput is 50/s. A request can afford to wait `300 − 20 = 280 ms`, which at 20 ms per request corresponds to about 14 queued requests. An admission rule that rejects once predicted wait exceeds the remaining deadline should therefore act well before the hard bound of 20; a threshold of 14 is the deadline-driven value, while 20 is the capacity-driven one. The difference is the point of the drill: the queue bound and the deadline bound are not the same number.

<a id="understanding"></a>
## Understanding check

Answer these before moving on. The answers follow the questions; read them only after committing to your own.

**1. Why does doubling the queue capacity not improve throughput under sustained overload?**

Because accepted throughput is limited by `μ`, the service rate. Extra capacity changes how long the queue takes to fill and how long a request can wait; it does not add service capacity. Under sustained `λ > μ`, the excess still has to be rejected or delayed, and a larger buffer mainly hides the overload for longer while increasing worst-case wait and stale work.

**2. A caller has 200 ms left, the service takes 20 ms, and the predicted queue wait is already 300 ms. What should admission do, and why?**

Reject the request before enqueueing it. It cannot finish within the caller's remaining budget, so accepting it consumes a queue slot and worker time that could serve a request that can still succeed. The caller gets a fast, actionable failure instead of a late timeout, and the queue does not grow with work that is already doomed.

**3. With `λ = 120`, `μ = 100`, `B = 40`, and 10 ms service time, what happens, and what is the steady-state rejection share with no retries?**

The queue gains 20 requests/s and fills in `40 / 20 = 2 s`. The maximum wait is `40 / 100 = 0.4 s`. After that, the accepted rate is 100/s and the rejected share is `1 − 100/120 ≈ 16.7%`. Throughput is unchanged by the bound; the bound only determines how long the system waits before making the rejection explicit.

**4. Why can a retry policy make the rejection share worse even when it helps an individual caller?**

Because retries are new arrivals. They raise the offered attempt rate while `μ` stays the same, so a larger share of attempts must be rejected to keep accepted throughput at capacity. Without a retry budget or backoff, the retries consume the same scarce capacity and lengthen the overload they were meant to survive.
