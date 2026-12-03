"""
CineMatch AI - Model Training Script (train_model.py)
Orchestrates dataset verification, feature engineering, Content-Based TF-IDF vectorization,
Collaborative SVD Matrix Factorization, model artifact serialization, and test evaluation.

Usage:
    python train_model.py
"""

import os
import sys
import time

# Ensure project root is in sys.path
PROJECT_ROOT = os.path.dirname(os.path.abspath(__file__))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

from model import CineMatchModel
from data.sample_data import generate_sample_datasets

def train():
    start_time = time.time()
    print("=" * 75)
    print(" CineMatch AI: Recommendation Model Training Pipeline")
    print("=" * 75)

    data_dir = os.path.abspath(os.path.join(PROJECT_ROOT, "..", "..", "data")) if not os.path.exists(os.path.join(PROJECT_ROOT, "data")) else os.path.join(PROJECT_ROOT, "data")
    models_dir = os.path.join(PROJECT_ROOT, "models")
    movies_csv = os.path.join(data_dir, "movies_master.csv")
    credits_csv = os.path.join(data_dir, "movie_credits.csv")
    ratings_csv = os.path.join(data_dir, "user_ratings.csv")

    # 1. Dataset Verification
    if not (os.path.exists(movies_csv) and os.path.exists(credits_csv) and os.path.exists(ratings_csv)):
        print("\n[WARNING] Dataset files not found in 'data/' folder.")
        print("[INFO] Generating sample benchmark TMDB & MovieLens datasets for instant execution...")
        generate_sample_datasets()
        print("[OK] Benchmark datasets created.\n")
    else:
        print("\n[OK] Found existing dataset files in data/ directory.")
        print(f"     - Movies:   {movies_csv}")
        print(f"     - Credits:  {credits_csv}")
        print(f"     - Ratings:  {ratings_csv}\n")

    # 2. Pipeline Initialization & Training
    model = CineMatchModel(max_features=5000, n_svd_components=15)
    model.fit(
        movies_csv=movies_csv,
        credits_csv=credits_csv,
        ratings_csv=ratings_csv
    )

    # 3. Model Diagnostics & Statistics
    num_movies = len(model.movie_records)
    num_users = len(model.collaborative_engine.user_ids)
    exp_var = model.collaborative_engine.explained_variance_ratio_
    total_var = sum(exp_var) * 100 if exp_var is not None else 0.0

    print("\n" + "-" * 75)
    print(" MODEL DIAGNOSTICS & SUMMARY")
    print("-" * 75)
    print(f" * Catalog Movies Count:        {num_movies:,}")
    print(f" * Active Users in Matrix:      {num_users:,}")
    print(f" * SVD Latent Dimensions:       {model.collaborative_engine.n_components}")
    print(f" * SVD Cumulative Variance:     {total_var:.2f}%")
    print("-" * 75)

    # 4. Save Artifacts to Disk
    model.save(models_dir)

    # 5. Sanity Test Recommendation Query
    test_movie = model.movie_records[0].title if model.movie_records else "Avatar"
    test_user = model.collaborative_engine.user_ids[0] if model.collaborative_engine.user_ids else 1
    alpha_test = 0.5

    print(f"\n[TEST QUERY] Generating Top 5 Hybrid Recommendations for '{test_movie}' (User #{test_user}, Alpha={alpha_test}):")
    recommendations = model.recommend(
        query_title=test_movie,
        user_id=test_user,
        alpha=alpha_test,
        top_n=5
    )

    print(f"{'Rank':<5} | {'Title':<28} | {'Year':<6} | {'Match %':<8} | {'TMDB ★':<7} | {'Director'}")
    print("-" * 80)
    for rank, rec in enumerate(recommendations, 1):
        genres_str = ", ".join(rec["genres"][:2])
        print(f"#{rank:<4} | {rec['title'][:27]:<28} | {rec['release_year']:<6} | {rec['match_score']}%    | ★ {rec['vote_average']:<4} | {rec['director']}")

    elapsed = time.time() - start_time
    print("-" * 80)
    print(f"[SUCCESS] Training and verification completed in {elapsed:.2f} seconds.")
    print("=" * 75 + "\n")

if __name__ == "__main__":
    train()

