"""
Foundations of Data Science (FDS) - 10-Year Cinema Analytics & Recommendation Modeling
Temporal Span: 2014 - 2024

Modules:
1. Data Ingestion & Schema Verification (10-Year CSV Datasets)
2. Descriptive Statistics & Data Distributions (Mean, Std, Median, IQR, Skewness)
3. Exploratory Data Analysis (EDA):
   - Decade Box Office & Budget Trends (2014-2024)
   - Financial ROI Analysis (Return on Investment)
   - Genre & Language Distribution Across the Decade
   - Pearson Correlation Matrix Heatmap
4. Machine Learning Algorithms:
   - Content-Based Filtering: Cosine Similarity over Metadata Feature Tags
   - Collaborative Filtering: Mean-Centered Latent Factor Matrix Factorization via SVD
   - 80/20 Train/Test Split
   - Evaluation Metrics: RMSE, MAE, SVD Explained Variance, Precision@5, Recall@5, F1@5
5. High-Resolution Visualizations (saved to data/charts/)
"""

import os
import sys
import csv
import math
import random
import numpy as np

# Configure headless matplotlib
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

PROJECT_ROOT = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.dirname(PROJECT_ROOT)
CHARTS_DIR = os.path.join(DATA_DIR, "charts")
os.makedirs(CHARTS_DIR, exist_ok=True)

CSV_MOVIES = os.path.join(DATA_DIR, "movies_master.csv")
CSV_RATINGS = os.path.join(DATA_DIR, "user_ratings.csv")

def compute_stats(values):
    """Compute descriptive statistics: mean, std, median, iqr, skewness."""
    arr = np.array(values, dtype=float)
    n = len(arr)
    if n == 0:
        return {}
    mean_val = float(np.mean(arr))
    std_val = float(np.std(arr, ddof=1)) if n > 1 else 0.0
    median_val = float(np.median(arr))
    q25, q75 = float(np.percentile(arr, 25)), float(np.percentile(arr, 75))
    iqr_val = q75 - q25
    if std_val > 0 and n > 2:
        skew_val = float(np.sum((arr - mean_val) ** 3) / ((n - 1) * (std_val ** 3)))
    else:
        skew_val = 0.0
    return {
        "mean": mean_val, "std": std_val, "median": median_val,
        "iqr": iqr_val, "skew": skew_val, "min": float(np.min(arr)), "max": float(np.max(arr))
    }

def pearson_r(x, y):
    """Compute Pearson correlation coefficient between two lists."""
    xa, ya = np.array(x, dtype=float), np.array(y, dtype=float)
    if len(xa) < 2:
        return 0.0
    x_mean, y_mean = np.mean(xa), np.mean(ya)
    num = np.sum((xa - x_mean) * (ya - y_mean))
    den = math.sqrt(np.sum((xa - x_mean) ** 2) * np.sum((ya - y_mean) ** 2))
    return float(num / den) if den > 0 else 0.0

def run_fds_analysis():
    print("=" * 82)
    print(" FOUNDATIONS OF DATA SCIENCE (FDS): 10-YEAR MOVIE ANALYTICS (2014-2024)")
    print("=" * 82)

    # 1. Load Data
    print(f"\n[1/5] Ingesting CSV datasets from {DATA_DIR}...")
    movies = []
    with open(CSV_MOVIES, mode="r", encoding="utf-8", errors="ignore") as f:
        reader = csv.DictReader(f)
        for row in reader:
            raw_id = row.get("movie_id") or row.get("id")
            if not raw_id or not raw_id.isdigit():
                continue
            rel_date = (row.get("release_date") or "").strip()
            raw_year = row.get("release_year") or (rel_date[:4] if len(rel_date) >= 4 and rel_date[:4].isdigit() else "0")
            budget = float(row.get("budget_usd") or row.get("budget") or 0)
            revenue = float(row.get("revenue_usd") or row.get("revenue") or 0)
            roi = float(row["roi_percentage"]) if row.get("roi_percentage") else ((revenue - budget) / budget * 100.0 if budget > 0 else 0.0)
            vote_avg = float(row.get("vote_average") or 0)
            vote_cnt = int(float(row.get("vote_count") or 0))
            weighted = float(row["weighted_rating"]) if row.get("weighted_rating") else vote_avg
            movies.append({
                "movie_id": int(raw_id),
                "title": (row.get("title") or "").strip(),
                "year": int(raw_year),
                "date": rel_date,
                "genres": [g.strip() for g in (row.get("genres") or "").split(",") if g.strip()],
                "director": row.get("director") or "",
                "lead_cast": row.get("lead_cast") or "",
                "language": row.get("language") or row.get("original_language") or "en",
                "budget_usd": budget,
                "revenue_usd": revenue,
                "roi_percentage": roi,
                "runtime_minutes": float(row.get("runtime_minutes") or row.get("runtime") or 0),
                "vote_average": vote_avg,
                "vote_count": vote_cnt,
                "popularity": float(row.get("popularity") or 0),
                "weighted_rating": weighted,
                "overview": row.get("overview") or "",
                "keywords": row.get("keywords") or ""
            })

    ratings = []
    with open(CSV_RATINGS, mode="r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            ratings.append({
                "userId": int(row["userId"]),
                "movieId": int(row["movieId"]),
                "rating": float(row["rating"]),
                "timestamp": int(row["timestamp"])
            })

    unique_users = len(set(r["userId"] for r in ratings))
    print(f"  ✓ Movies Dataset:  {len(movies)} feature films (2014-2024)")
    print(f"  ✓ Ratings Dataset: {len(ratings)} user ratings across {unique_users} active cinephile profiles")

    # 2. Descriptive Statistics
    print("\n[2/5] Quantitative Metrics: Summary & Distribution Statistics:")
    metrics_map = {
        "budget_usd": ("Budget ($USD)", [m["budget_usd"] for m in movies]),
        "revenue_usd": ("Revenue ($USD)", [m["revenue_usd"] for m in movies]),
        "roi_percentage": ("ROI (%)", [m["roi_percentage"] for m in movies]),
        "runtime_minutes": ("Runtime (min)", [m["runtime_minutes"] for m in movies]),
        "vote_average": ("Rating (0-10)", [m["vote_average"] for m in movies]),
        "vote_count": ("Vote Count", [m["vote_count"] for m in movies]),
        "popularity": ("Popularity", [m["popularity"] for m in movies]),
    }

    print("-" * 82)
    print(f"{'Feature Name':<16} | {'Mean':>12} | {'Std Dev':>12} | {'Median':>10} | {'IQR':>10} | {'Skew':>8}")
    print("-" * 82)
    for key, (label, vals) in metrics_map.items():
        st = compute_stats(vals)
        print(f"{label:<16} | {st['mean']:>12.2f} | {st['std']:>12.2f} | {st['median']:>10.2f} | {st['iqr']:>10.2f} | {st['skew']:>8.2f}")
    print("-" * 82)

    # 3. 10-Year Temporal Evolution (2014-2024)
    print("\n[3/5] 10-Year Temporal Trends (2014-2024):")
    years = sorted(list(set(m["year"] for m in movies)))
    yearly_data = {}
    for y in years:
        y_movies = [m for m in movies if m["year"] == y]
        b_sum = sum(m["budget_usd"] for m in y_movies) / 1e6
        r_sum = sum(m["revenue_usd"] for m in y_movies) / 1e6
        v_avg = sum(m["vote_average"] for m in y_movies) / len(y_movies)
        rois = [m["roi_percentage"] for m in y_movies]
        med_roi = float(np.median(rois))
        yearly_data[y] = {
            "count": len(y_movies), "budget_m": b_sum, "rev_m": r_sum,
            "vote_avg": v_avg, "med_roi": med_roi
        }

    print("-" * 82)
    print(f"{'Year':<6} | {'Films':>6} | {'Total Budget ($M)':>18} | {'Total Revenue ($M)':>18} | {'Avg Rating':>11} | {'Median ROI %':>12}")
    print("-" * 82)
    for y in years:
        d = yearly_data[y]
        print(f"{y:<6} | {d['count']:>6} | {d['budget_m']:>18.1f} | {d['rev_m']:>18.1f} | {d['vote_avg']:>11.2f} | {d['med_roi']:>12.1f}%")
    print("-" * 82)

    # Top 5 ROI films
    sorted_roi = sorted(movies, key=lambda x: x["roi_percentage"], reverse=True)
    print("\n  >> Top 5 Highest Return on Investment (ROI) Films of the Decade:")
    for rank, m in enumerate(sorted_roi[:5], 1):
        print(f"     #{rank} {m['title']} ({m['year']}) - ROI: {m['roi_percentage']:,.1f}% (Budget: ${m['budget_usd']/1e6:.2f}M -> Revenue: ${m['revenue_usd']/1e6:.2f}M)")

    # 4. Pearson Correlation Matrix
    corr_vars = [
        ("Budget", [m["budget_usd"] for m in movies]),
        ("Revenue", [m["revenue_usd"] for m in movies]),
        ("Runtime", [m["runtime_minutes"] for m in movies]),
        ("Rating", [m["vote_average"] for m in movies]),
        ("Votes", [m["vote_count"] for m in movies]),
        ("Popularity", [m["popularity"] for m in movies]),
    ]
    n_vars = len(corr_vars)
    corr_matrix = np.zeros((n_vars, n_vars))
    for i in range(n_vars):
        for j in range(n_vars):
            corr_matrix[i, j] = pearson_r(corr_vars[i][1], corr_vars[j][1])

    print("\n[4/5] Pearson Correlation Matrix (r):")
    header_str = " " * 12 + " | ".join(f"{cv[0][:6]:>7}" for cv in corr_vars)
    print(header_str)
    print("-" * len(header_str))
    for i in range(n_vars):
        row_str = f"{corr_vars[i][0]:<10} | " + " | ".join(f"{corr_matrix[i, j]:>7.3f}" for j in range(n_vars))
        print(row_str)

    # 5. Machine Learning Evaluation (Mean-Centered SVD Collaborative Filtering)
    print("\n[5/5] Collaborative Filtering Matrix Factorization (Mean-Centered SVD) on 80/20 Train-Test Split:")
    random.seed(42)
    shuffled_ratings = list(ratings)
    random.shuffle(shuffled_ratings)
    
    split_idx = int(len(shuffled_ratings) * 0.8)
    train_set = shuffled_ratings[:split_idx]
    test_set = shuffled_ratings[split_idx:]

    all_user_ids = sorted(list(set(r["userId"] for r in ratings)))
    all_movie_ids = sorted(list(set(m["movie_id"] for m in movies)))
    u_to_idx = {uid: i for i, uid in enumerate(all_user_ids)}
    m_to_idx = {mid: j for j, mid in enumerate(all_movie_ids)}

    # Compute User Mean Ratings on Training Set
    user_train_ratings = {}
    for r in train_set:
        user_train_ratings.setdefault(r["userId"], []).append(r["rating"])
    
    global_mean = float(np.mean([r["rating"] for r in train_set]))
    user_means = {uid: float(np.mean(scores)) for uid, scores in user_train_ratings.items()}

    # Construct Mean-Centered Interaction Matrix
    R_train_norm = np.zeros((len(all_user_ids), len(all_movie_ids)))
    for r in train_set:
        u_idx = u_to_idx.get(r["userId"])
        m_idx = m_to_idx.get(r["movieId"])
        if u_idx is not None and m_idx is not None:
            u_mean = user_means.get(r["userId"], global_mean)
            R_train_norm[u_idx, m_idx] = r["rating"] - u_mean

    # SVD Factorization
    # R_norm ~= U_k * S_k * Vt_k
    U, S, Vt = np.linalg.svd(R_train_norm, full_matrices=False)
    k = 15  # 15 latent factor dimensions
    U_k = U[:, :k]
    S_k = np.diag(S[:k])
    Vt_k = Vt[:k, :]
    R_pred_norm = np.dot(np.dot(U_k, S_k), Vt_k)

    # Reconstructed full ratings matrix: R_pred = user_mean + R_pred_norm
    R_pred = np.zeros_like(R_pred_norm)
    for uid, u_idx in u_to_idx.items():
        u_mean = user_means.get(uid, global_mean)
        R_pred[u_idx, :] = np.clip(u_mean + R_pred_norm[u_idx, :], 1.0, 5.0)

    # Test Set Evaluation
    actuals = []
    predictions = []

    for r in test_set:
        act = r["rating"]
        u_idx = u_to_idx.get(r["userId"])
        m_idx = m_to_idx.get(r["movieId"])
        if u_idx is not None and m_idx is not None:
            pred = R_pred[u_idx, m_idx]
        else:
            pred = global_mean
        actuals.append(act)
        predictions.append(pred)

    act_arr, pred_arr = np.array(actuals), np.array(predictions)
    rmse = math.sqrt(float(np.mean((act_arr - pred_arr) ** 2)))
    mae = float(np.mean(np.abs(act_arr - pred_arr)))
    total_energy = float(np.sum(S ** 2))
    retained_energy = float(np.sum(S[:k] ** 2))
    explained_var = (retained_energy / total_energy) * 100.0 if total_energy > 0 else 0.0

    print(f"  * Test Samples:                  {len(test_set)}")
    print(f"  * Root Mean Squared Error (RMSE): {rmse:.4f}")
    print(f"  * Mean Absolute Error (MAE):     {mae:.4f}")
    print(f"  * Latent Factor Dimensions (k):  {k}")
    print(f"  * SVD Explained Variance:        {explained_var:.2f}%")

    # Precision@5 & Recall@5 Ranking Evaluation
    top_k = 5
    user_test_ratings = {}
    for r in test_set:
        user_test_ratings.setdefault(r["userId"], []).append((r["movieId"], r["rating"]))

    prec_list, rec_list = [], []
    for uid, items in user_test_ratings.items():
        # Items rated >= 4.0 in user's test set considered relevant
        relevant = set([mid for mid, score in items if score >= 4.0])
        if not relevant:
            continue
        u_idx = u_to_idx[uid]
        test_movie_ids = [mid for mid, _ in items]
        # Rank only test-held items for fair evaluation
        user_scores = [(mid, R_pred[u_idx, m_to_idx[mid]]) for mid in test_movie_ids if mid in m_to_idx]
        user_scores.sort(key=lambda x: x[1], reverse=True)
        rec_movies = set([x[0] for x in user_scores[:min(top_k, len(user_scores))]])
        hits = len(rec_movies.intersection(relevant))
        
        prec = hits / len(rec_movies) if len(rec_movies) > 0 else 0.0
        rec = hits / len(relevant) if len(relevant) > 0 else 0.0
        prec_list.append(prec)
        rec_list.append(rec)

    avg_prec = float(np.mean(prec_list)) if prec_list else 0.0
    avg_rec = float(np.mean(rec_list)) if rec_list else 0.0
    f1_k = (2 * avg_prec * avg_rec) / (avg_prec + avg_rec) if (avg_prec + avg_rec) > 0 else 0.0

    print(f"  * Precision@{top_k}:                  {avg_prec:.4f} ({avg_prec*100:.1f}%)")
    print(f"  * Recall@{top_k}:                     {avg_rec:.4f} ({avg_rec*100:.1f}%)")
    print(f"  * F1-Score@{top_k}:                   {f1_k:.4f}")

    # =========================================================================
    # GENERATE 5 PUBLICATION-GRADE VISUAL CHARTS
    # =========================================================================
    print("\n[INFO] Rendering 5 publication-grade Data Science figures...")

    # Figure 1: 10-Year Temporal Revenue & Budget
    fig, ax1 = plt.subplots(figsize=(10, 5))
    x_pos = np.arange(len(years))
    width = 0.38
    b_vals = [yearly_data[y]["budget_m"] for y in years]
    r_vals = [yearly_data[y]["rev_m"] for y in years]
    ax1.bar(x_pos - width/2, b_vals, width, label="Total Budget ($M USD)", color="#3B82F6", alpha=0.88, edgecolor="black", linewidth=0.5)
    ax1.bar(x_pos + width/2, r_vals, width, label="Global Revenue ($M USD)", color="#10B981", alpha=0.88, edgecolor="black", linewidth=0.5)
    ax1.set_xlabel("Release Year (2014 - 2024)", fontsize=11, fontweight="bold")
    ax1.set_ylabel("USD (Millions)", fontsize=11, fontweight="bold")
    ax1.set_title("10-Year Cinema Economics: Production Budget vs. Global Box Office Revenue", fontsize=12, fontweight="bold", pad=12)
    ax1.set_xticks(x_pos)
    ax1.set_xticklabels(years, fontweight="bold")
    ax1.legend(loc="upper left")
    ax1.grid(axis="y", linestyle="--", alpha=0.3)
    plt.tight_layout()
    p1 = os.path.join(CHARTS_DIR, "1_decade_revenue_budget_trends.png")
    plt.savefig(p1, dpi=200)
    plt.close()
    print(f"  ✓ Chart 1: {p1}")

    # Figure 2: Box Office ROI Scatter
    plt.figure(figsize=(10, 5.5))
    budgets = [m["budget_usd"] / 1e6 for m in movies]
    revenues = [m["revenue_usd"] / 1e6 for m in movies]
    ratings_scatter = [m["vote_average"] for m in movies]
    pops = [m["popularity"] for m in movies]
    
    scatter = plt.scatter(budgets, revenues, c=ratings_scatter, cmap="coolwarm", s=[p * 1.6 for p in pops], alpha=0.85, edgecolors="black", linewidths=0.5)
    cbar = plt.colorbar(scatter)
    cbar.set_label("TMDB Vote Average", fontsize=10, fontweight="bold")
    plt.xlabel("Production Budget ($ Millions USD)", fontsize=11, fontweight="bold")
    plt.ylabel("Worldwide Gross Revenue ($ Millions USD)", fontsize=11, fontweight="bold")
    plt.title("Box Office Scalability & ROI: Budget vs. Revenue by Film Rating (2014-2024)", fontsize=12, fontweight="bold", pad=12)
    plt.grid(True, linestyle="--", alpha=0.3)
    for m in sorted_roi[:3]:
        plt.annotate(m["title"], (m["budget_usd"]/1e6, m["revenue_usd"]/1e6), xytext=(5, 5), textcoords="offset points", fontsize=8, fontweight="bold")
    plt.tight_layout()
    p2 = os.path.join(CHARTS_DIR, "2_box_office_roi_scatter.png")
    plt.savefig(p2, dpi=200)
    plt.close()
    print(f"  ✓ Chart 2: {p2}")

    # Figure 3: Genre Distribution
    genre_freq = {}
    for m in movies:
        for g in m["genres"]:
            genre_freq[g] = genre_freq.get(g, 0) + 1
    top_genres = sorted(genre_freq.items(), key=lambda x: x[1], reverse=True)[:10]
    g_names = [x[0] for x in top_genres][::-1]
    g_counts = [x[1] for x in top_genres][::-1]

    plt.figure(figsize=(9, 4.8))
    bars = plt.barh(g_names, g_counts, color="#EA5434", alpha=0.9, edgecolor="black", linewidth=0.5)
    plt.xlabel("Number of Feature Films", fontsize=11, fontweight="bold")
    plt.title("Top 10 Film Genres Across the 2014-2024 Decade", fontsize=12, fontweight="bold", pad=12)
    plt.grid(axis="x", linestyle="--", alpha=0.3)
    for b in bars:
        plt.text(b.get_width() + 0.4, b.get_y() + b.get_height()/2, f"{int(b.get_width())}", va="center", fontsize=9, fontweight="bold")
    plt.tight_layout()
    p3 = os.path.join(CHARTS_DIR, "3_genre_distribution_past_10_years.png")
    plt.savefig(p3, dpi=200)
    plt.close()
    print(f"  ✓ Chart 3: {p3}")

    # Figure 4: Correlation Heatmap
    plt.figure(figsize=(8, 6.2))
    plt.imshow(corr_matrix, cmap="Blues", interpolation="nearest")
    plt.colorbar(label="Pearson Correlation (r)")
    labels = [cv[0] for cv in corr_vars]
    plt.xticks(range(n_vars), labels, rotation=45, ha="right", fontsize=9, fontweight="bold")
    plt.yticks(range(n_vars), labels, fontsize=9, fontweight="bold")
    for i in range(n_vars):
        for j in range(n_vars):
            val = corr_matrix[i, j]
            txt_color = "white" if abs(val) > 0.55 else "black"
            plt.text(j, i, f"{val:.2f}", ha="center", va="center", color=txt_color, fontweight="bold", fontsize=10)
    plt.title("Foundations of Data Science: Feature Correlation Heatmap", fontsize=12, fontweight="bold", pad=12)
    plt.tight_layout()
    p4 = os.path.join(CHARTS_DIR, "4_correlation_heatmap.png")
    plt.savefig(p4, dpi=200)
    plt.close()
    print(f"  ✓ Chart 4: {p4}")

    # Figure 5: Model Evaluation Metrics
    plt.figure(figsize=(7.5, 4.8))
    metric_labels = ["RMSE\n(Error)", "MAE\n(Error)", "Precision@5\n(Accuracy)", "Recall@5\n(Coverage)", "F1@5\n(Harmonic)"]
    metric_vals = [rmse, mae, avg_prec, avg_rec, f1_k]
    colors = ["#EF4444", "#F59E0B", "#10B981", "#3B82F6", "#8B5CF6"]
    bars = plt.bar(metric_labels, metric_vals, color=colors, alpha=0.9, edgecolor="black", width=0.52)
    plt.ylabel("Score / Error Metric", fontsize=11, fontweight="bold")
    plt.title("Recommendation System Performance Metrics (80/20 Test Split)", fontsize=12, fontweight="bold", pad=12)
    plt.ylim(0, max(metric_vals) * 1.3)
    plt.grid(axis="y", linestyle="--", alpha=0.3)
    for b in bars:
        plt.text(b.get_x() + b.get_width()/2, b.get_height() + 0.025, f"{b.get_height():.3f}", ha="center", fontsize=10, fontweight="bold")
    plt.tight_layout()
    p5 = os.path.join(CHARTS_DIR, "5_model_evaluation_metrics.png")
    plt.savefig(p5, dpi=200)
    plt.close()
    print(f"  ✓ Chart 5: {p5}")

    print("\n" + "=" * 82)
    print(" [COMPLETED] All Foundations of Data Science Analysis & Visualizations Finished!")
    print("=" * 82)

if __name__ == "__main__":
    run_fds_analysis()
