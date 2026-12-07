#ifndef SCHEDULER_H
#define SCHEDULER_H

#include "process.h"

typedef struct {
    double utilization;
    double average_waiting;
    double average_turnaround;
    double throughput;
    int elapsed;
    int total_busy;
    int completed;
} Metrics;

int run_balls(Process *processes, int process_count, int cpu_count,
              CPU *cpus, GanttSlot **timeline, int *timeline_count,
              Metrics *metrics);
void print_results(const Process *processes, int process_count,
                   const CPU *cpus, int cpu_count,
                   const GanttSlot *timeline, int timeline_count,
                   const Metrics *metrics);

#endif
