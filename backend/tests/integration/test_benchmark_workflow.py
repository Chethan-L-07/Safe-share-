import os
import sys
import json

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))
from fastapi.testclient import TestClient
from app.main import app


def test_benchmark_endpoints():
    client = TestClient(app)

    # 1. Test Literature Summary
    res_lit = client.get("/api/benchmark/literature-summary")
    assert res_lit.status_code == 200, f"Expected 200, got {res_lit.status_code}"
    lit_data = res_lit.json()
    assert "SafeShare" in lit_data["title"]
    assert len(lit_data["literature_survey"]) == 5
    assert len(lit_data["core_metrics"]) == 8
    print("[TEST PASS] Literature summary verified (5 papers, 8 core metrics).")

    # 2. Test Dataset Synthesis
    res_ds = client.post("/api/benchmark/generate-dataset", json={"count": 2, "add_noise": True})
    assert res_ds.status_code == 200, f"Expected 200, got {res_ds.status_code}"
    ds_data = res_ds.json()
    assert ds_data["status"] == "SUCCESS"
    assert ds_data["generated_count"] == 2
    print("[TEST PASS] Synthetic dataset generator produced 2 annotated test documents.")

    # 3. Test Benchmark Execution
    res_run = client.post("/api/benchmark/run", json={"sample_count": 2})
    assert res_run.status_code == 200, f"Expected 200, got {res_run.status_code}"
    run_data = res_run.json()
    assert run_data["status"] == "COMPLETED"
    assert len(run_data["comparison_table"]) == 8
    print("[TEST PASS] Benchmark execution evaluated dual methods across 8 metrics.")

    # 4. Test Latest Benchmark Retrieval
    res_latest = client.get("/api/benchmark/latest")
    assert res_latest.status_code == 200, f"Expected 200, got {res_latest.status_code}"
    latest_data = res_latest.json()
    assert latest_data["status"] == "COMPLETED"
    print("[TEST PASS] Latest benchmark cached data retrieved successfully.")

    print("\nALL BENCHMARK & RESEARCH TESTS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    test_benchmark_endpoints()
