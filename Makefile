CC = gcc
CFLAGS = -std=c11 -Wall -Wextra -pedantic -O2

all: parallelpulse

parallelpulse: main.c scheduler.c scheduler.h process.h
	$(CC) $(CFLAGS) main.c scheduler.c -o parallelpulse

clean:
	rm -f parallelpulse parallelpulse.exe
