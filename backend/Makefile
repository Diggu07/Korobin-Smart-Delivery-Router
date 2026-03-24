# ============================================================
# Makefile – Kōrobin C++ Backend
# Usage:  make           → build korobin.exe
#         make clean     → remove build artifacts
#
# Requires: MinGW g++ on Windows (or any GCC-based compiler)
# ============================================================

CXX      = g++
CXXFLAGS = -std=c++17 -O2 -Wall -Wextra
TARGET   = korobin.exe
SRCS     = main.cpp graph.cpp
OBJS     = $(SRCS:.cpp=.o)

.PHONY: all clean

all: $(TARGET)
	@echo "Build successful: $(TARGET)"

$(TARGET): $(OBJS)
	$(CXX) $(CXXFLAGS) -o $@ $^

%.o: %.cpp graph.h
	$(CXX) $(CXXFLAGS) -c -o $@ $<

clean:
	del /Q *.o $(TARGET) 2>nul || true
