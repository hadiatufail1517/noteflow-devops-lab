import argparse
import statistics
import time
from concurrent.futures import ThreadPoolExecutor, as_completed

import requests


def request(url):
    start = time.perf_counter()
    response = requests.get(url, timeout=10)
    return response.status_code, time.perf_counter() - start


def main():
    parser = argparse.ArgumentParser(description="Generate concurrent NoteFlow API health traffic")
    parser.add_argument("--url", default="http://127.0.0.1:5000/health")
    parser.add_argument("--users", type=int, default=20)
    parser.add_argument("--requests", type=int, default=1000)
    args = parser.parse_args()
    durations = []
    failures = 0
    started = time.perf_counter()
    with ThreadPoolExecutor(max_workers=args.users) as pool:
        tasks = [pool.submit(request, args.url) for _ in range(args.requests)]
        for task in as_completed(tasks):
            status, elapsed = task.result()
            durations.append(elapsed)
            failures += status >= 400
    total = time.perf_counter() - started
    ordered = sorted(durations)
    p95 = ordered[min(len(ordered) - 1, int(.95 * len(ordered)))]
    print(f"requests={len(durations)} failures={failures} throughput_rps={len(durations) / total:.2f} "
          f"mean_ms={statistics.mean(durations) * 1000:.2f} p95_ms={p95 * 1000:.2f}")


if __name__ == "__main__":
    main()
