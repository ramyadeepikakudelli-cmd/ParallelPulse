#ifndef PROCESS_H
#define PROCESS_H

typedef struct {
    int pid;
    int arrival;
    int burst;
    int remaining;
    int first_start;
    int completion;
    int waiting;
    int turnaround;
    int started;
} Process;

typedef struct {
    int id;
    int busy_time;
} CPU;

typedef struct {
    int start;
    int end;
    int pid; /* -1 means IDLE */
} GanttSlot;

#endif
