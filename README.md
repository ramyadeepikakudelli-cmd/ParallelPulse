# ParallelPulse — Adaptive n-CPU Scheduling Simulator

## Assignment
Develop an original CPU scheduling algorithm for `n` CPUs, where `n` is entered by the user, and justify CPU utilization and process distribution.

## Proposed algorithm: Balanced Aging & Least-Load Scheduling (BALLS)
BALLS is a preemptive, time-quantum scheduler designed for a shared ready queue and multiple identical CPUs.

At each time boundary:
1. Add every process whose arrival time has been reached to the ready queue.
2. Consider every idle CPU. Select a ready process using the aging-aware score:
   `score = 2 * waiting_time - remaining_time`
   Higher score wins; ties go to earlier arrival, then lower process ID.
3. Assign that process to the idle CPU with the least accumulated busy time (ties: lower CPU ID).
4. Run each assigned process for one time unit. A process that has remaining work returns to the shared ready queue at the next boundary; completed processes leave the system.
5. Repeat until every process completes.

The aging term increases a process's score while it waits, reducing starvation. The remaining-time term gives shorter jobs preference, improving responsiveness. Least-busy CPU assignment balances work across CPUs.

## Important correctness note
The program is a simulator, not a kernel scheduler. CPUs are treated as identical and can execute one process each per time unit. The simulator assumes CPU-bound jobs and no context-switch overhead. Real-world utilization will be lower when context switching, I/O waits, affinity, and heterogeneous cores are included.

## Metrics
- CPU utilization = `total busy CPU time / (n * total elapsed time) * 100`
- Average waiting time = average of `completion - arrival - burst`
- Average turnaround time = average of `completion - arrival`
- Throughput = completed processes / elapsed time
- Per-CPU busy time and utilization
- Gantt chart per CPU

## Build and run (Linux, macOS, or Windows with MinGW)
```bash
make
./parallelpulse
```
Or compile directly:
```bash
gcc -std=c11 -Wall -Wextra -pedantic main.c scheduler.c -o parallelpulse
```
Windows PowerShell with MinGW:
```powershell
gcc -std=c11 -Wall -Wextra -pedantic main.c scheduler.c -o parallelpulse.exe
.\parallelpulse.exe
```

The program asks for CPU count and process details. Enter arrival time and CPU burst for each process. All times are integer time units.

## Sample input
- CPUs: 3
- Processes: 6
- P1: arrival 0, burst 5
- P2: arrival 0, burst 3
- P3: arrival 1, burst 7
- P4: arrival 2, burst 2
- P5: arrival 3, burst 4
- P6: arrival 4, burst 1

## Files
- `main.c`: input, validation, output
- `scheduler.c`, `scheduler.h`: BALLS simulation and metrics
- `process.h`: process and CPU structures
- `Makefile`: build targets
- `processes.txt`: sample workload
- `frontend/`: lightweight browser dashboard for entering a workload and visualizing the same scheduling policy
