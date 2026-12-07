#include <stdio.h>
#include <stdlib.h>
#include "scheduler.h"

int main(void) {
    int n, m, i;
    Process *p;
    CPU *cpus;
    GanttSlot *timeline = NULL;
    int timeline_count = 0;
    Metrics metrics;

    printf("====================================================\n");
    printf("       PARALLELPULSE: n-CPU SCHEDULING SIMULATOR\n");
    printf("       Algorithm: Balanced Aging & Least-Load (BALLS)\n");
    printf("====================================================\n");
    printf("Enter number of CPUs: ");
    if (scanf("%d", &m) != 1 || m < 1 || m > 128) {
        fprintf(stderr, "CPU count must be between 1 and 128.\n"); return 1;
    }
    printf("Enter number of processes: ");
    if (scanf("%d", &n) != 1 || n < 1 || n > 10000) {
        fprintf(stderr, "Process count must be between 1 and 10000.\n"); return 1;
    }
    p = (Process *)calloc((size_t)n, sizeof(Process));
    cpus = (CPU *)calloc((size_t)m, sizeof(CPU));
    if (!p || !cpus) { fprintf(stderr, "Memory allocation failed.\n"); free(p); free(cpus); return 1; }

    printf("\nEnter arrival time and CPU burst for each process.\n");
    for (i = 0; i < n; ++i) {
        p[i].pid = i + 1;
        printf("P%d (arrival burst): ", i + 1);
        if (scanf("%d %d", &p[i].arrival, &p[i].burst) != 2 ||
            p[i].arrival < 0 || p[i].burst < 1) {
            fprintf(stderr, "Arrival must be >= 0 and burst must be >= 1.\n");
            free(p); free(cpus); return 1;
        }
        p[i].remaining = p[i].burst;
    }

    if (!run_balls(p, n, m, cpus, &timeline, &timeline_count, &metrics)) {
        fprintf(stderr, "Simulation failed. Check input sizes.\n");
        free(p); free(cpus); return 1;
    }
    print_results(p, n, cpus, m, timeline, timeline_count, &metrics);
    printf("\nBALLS rationale: waiting jobs gain priority through aging; short jobs\n");
    printf("are favored by remaining-time awareness; CPUs receive work in least-busy order.\n");
    printf("The theoretical utilization ceiling is 100%% when enough work is ready\n");
    printf("to keep all CPUs occupied; this workload achieved %.2f%%.\n", metrics.utilization);

    free(timeline); free(p); free(cpus);
    return 0;
}
