#include <stdio.h>
#include <stdlib.h>
#include <limits.h>
#include "scheduler.h"

/* Return best READY process. A process is ready if arrived and has work. */
static int choose_process(Process *p, int n, int m, int now, const int *running) {
    int i, best = -1;
    long best_score = LONG_MIN;
    for (i = 0; i < n; ++i) {
        int j, is_running = 0, waiting;
        long score;
        if (p[i].arrival > now || p[i].remaining <= 0) continue;
        for (j = 0; j < m; ++j) if (running[j] == i) { is_running = 1; break; }
        if (is_running) continue;
        waiting = now - p[i].arrival - (p[i].burst - p[i].remaining);
        if (waiting < 0) waiting = 0;
        score = 2L * waiting - p[i].remaining;
        if (best == -1 || score > best_score ||
            (score == best_score && p[i].arrival < p[best].arrival) ||
            (score == best_score && p[i].arrival == p[best].arrival && p[i].pid < p[best].pid)) {
            best = i;
            best_score = score;
        }
    }
    return best;
}

int run_balls(Process *p, int n, int m, CPU *cpus,
              GanttSlot **timeline, int *timeline_count, Metrics *metrics) {
    int now = 0, done = 0, capacity = 0, count = 0;
    int *running;
    GanttSlot *slots = NULL;
    long total_wait = 0, total_turn = 0;
    int i;

    if (!p || n <= 0 || m <= 0 || !cpus || !timeline || !timeline_count || !metrics) return 0;
    running = (int *)malloc((size_t)m * sizeof(int));
    if (!running) return 0;
    for (i = 0; i < m; ++i) { cpus[i].id = i; cpus[i].busy_time = 0; running[i] = -1; }

    while (done < n) {
        int c;
        /* Repeatedly dispatch to the least-busy idle CPU. */
        for (;;) {
            int target = -1;
            int selected;
            for (c = 0; c < m; ++c) {
                if (running[c] == -1 &&
                    (target == -1 || cpus[c].busy_time < cpus[target].busy_time ||
                     (cpus[c].busy_time == cpus[target].busy_time && c < target)))
                    target = c;
            }
            if (target == -1) break;
            selected = choose_process(p, n, m, now, running);
            if (selected < 0) break;
            running[target] = selected;
            if (!p[selected].started) {
                p[selected].started = 1;
                p[selected].first_start = now;
            }
        }

        /* Record one slot for each CPU at this time boundary. */
        for (c = 0; c < m; ++c) {
            if (count == capacity) {
                int new_capacity = capacity == 0 ? 32 : capacity * 2;
                GanttSlot *tmp = (GanttSlot *)realloc(slots, (size_t)new_capacity * sizeof(GanttSlot));
                if (!tmp) { free(slots); free(running); return 0; }
                slots = tmp; capacity = new_capacity;
            }
            slots[count].start = now;
            slots[count].end = now + 1;
            slots[count].pid = running[c] == -1 ? -1 : p[running[c]].pid;
            ++count;
        }

        for (c = 0; c < m; ++c) {
            if (running[c] >= 0) {
                int idx = running[c];
                --p[idx].remaining;
                ++cpus[c].busy_time;
                if (p[idx].remaining == 0) {
                    p[idx].completion = now + 1;
                    p[idx].turnaround = p[idx].completion - p[idx].arrival;
                    p[idx].waiting = p[idx].turnaround - p[idx].burst;
                    total_turn += p[idx].turnaround;
                    total_wait += p[idx].waiting;
                    ++done;
                    running[c] = -1;
                } else {
                    /* One-unit preemption: return to shared ready pool next tick. */
                    running[c] = -1;
                }
            }
        }
        ++now;
        if (now > 1000000) { free(slots); free(running); return 0; }
    }
    free(running);
    metrics->elapsed = now;
    metrics->completed = done;
    metrics->total_busy = 0;
    for (i = 0; i < m; ++i) metrics->total_busy += cpus[i].busy_time;
    metrics->utilization = (double)metrics->total_busy / ((double)m * now) * 100.0;
    metrics->average_waiting = (double)total_wait / n;
    metrics->average_turnaround = (double)total_turn / n;
    metrics->throughput = (double)n / now;
    *timeline = slots;
    *timeline_count = count;
    return 1;
}

void print_results(const Process *p, int n, const CPU *cpus, int m,
                   const GanttSlot *timeline, int timeline_count,
                   const Metrics *x) {
    int i, c;
    printf("\n================ PROCESS RESULTS ================\n");
    printf("PID  Arrival  Burst  Completion  Waiting  Turnaround\n");
    for (i = 0; i < n; ++i)
        printf("P%-3d %-8d %-6d %-11d %-8d %d\n", p[i].pid, p[i].arrival,
               p[i].burst, p[i].completion, p[i].waiting, p[i].turnaround);
    printf("\n================ CPU GANTT CHART =================\n");
    for (c = 0; c < m; ++c) {
        printf("CPU %d: ", c + 1);
        for (i = c; i < timeline_count; i += m) {
            if (timeline[i].pid < 0) printf(" IDLE ");
            else printf(" P%d ", timeline[i].pid);
        }
        printf("\n");
    }
    printf("\n================ PERFORMANCE METRICS ============\n");
    printf("Elapsed time             : %d units\n", x->elapsed);
    printf("Total busy CPU time      : %d CPU-units\n", x->total_busy);
    printf("Aggregate CPU utilization: %.2f%%\n", x->utilization);
    printf("Average waiting time     : %.2f units\n", x->average_waiting);
    printf("Average turnaround time  : %.2f units\n", x->average_turnaround);
    printf("Throughput               : %.3f processes/unit\n", x->throughput);
    for (i = 0; i < m; ++i)
        printf("CPU %d busy: %d, utilization: %.2f%%\n", i + 1, cpus[i].busy_time,
               100.0 * cpus[i].busy_time / x->elapsed);
}
