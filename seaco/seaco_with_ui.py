import streamlit as st
import pandas as pd
import numpy as np
import random
import math
import matplotlib.pyplot as plt
import plotly.graph_objects as go
import plotly.express as px
from collections import defaultdict, Counter
import time

# Page configuration
st.set_page_config(
    page_title="SEACO Learning Path Recommender",
    page_icon="🎓",
    layout="wide",
    initial_sidebar_state="expanded"
)

# Custom CSS
st.markdown("""
    <style>
    .main-header {
        font-size: 2.5rem;
        font-weight: bold;
        color: #1f77b4;
        text-align: center;
        margin-bottom: 1rem;
    }
    .sub-header {
        font-size: 1.2rem;
        color: #555;
        text-align: center;
        margin-bottom: 2rem;
    }
    .metric-card {
        background-color: #f0f2f6;
        padding: 1rem;
        border-radius: 0.5rem;
        border-left: 4px solid #1f77b4;
    }
    </style>
""", unsafe_allow_html=True)

# Initialize session state
if 'data_loaded' not in st.session_state:
    st.session_state.data_loaded = False
if 'results' not in st.session_state:
    st.session_state.results = None

# Title
st.markdown('<div class="main-header">🎓 SEACO Learning Path Recommender</div>', unsafe_allow_html=True)
st.markdown('<div class="sub-header">Personalized Learning Path Optimization using  Saltatory Evolution Ant Colony Optimization</div>', unsafe_allow_html=True)

# Sidebar - Configuration
st.sidebar.title("⚙️ Configuration")

# File Upload Section
st.sidebar.header("📁 Data Upload")
uploaded_student_info = st.sidebar.file_uploader("Upload studentInfo.csv", type=['csv'])
uploaded_student_vle = st.sidebar.file_uploader("Upload studentVle.csv", type=['csv'])
uploaded_student_assess = st.sidebar.file_uploader("Upload studentAssessment.csv", type=['csv'])

# Algorithm Parameters
st.sidebar.header("🔧 Algorithm Parameters")
MODULE = st.sidebar.text_input("Module Code", value="AAA")
PRESENTATION = st.sidebar.text_input("Presentation Code", value="2013J")

with st.sidebar.expander("ACO Parameters"):
    alpha = st.slider("Alpha (α) - Pheromone influence", 0.1, 5.0, 1.0, 0.1)
    beta = st.slider("Beta (β) - Heuristic influence", 0.1, 10.0, 5.0, 0.5)
    rho = st.slider("Rho (ρ) - Evaporation rate", 0.01, 0.5, 0.1, 0.01)
    Q = st.slider("Q - Pheromone deposit", 0.01, 1.0, 0.1, 0.01)
    M = st.slider("M - Number of ants", 10, 200, 100, 10)
    Tmax = st.slider("Max iterations", 50, 500, 200, 50)

with st.sidebar.expander("SEACO Parameters"):
    Tins_values = st.multiselect("Injection iterations (Tins)", [10, 20, 30, 40, 50], default=[10, 20, 30])
    hs = st.slider("hs - Gain weight", 0.0, 1.0, 0.5, 0.1)
    ht = st.slider("ht - Cost weight", 0.0, 1.0, 0.5, 0.1)
    a_smooth = st.slider("Smoothing factor", 0.0, 1.0, 0.6, 0.1)

train_test_split = st.sidebar.slider("Train/Test Split", 0.5, 0.9, 0.7, 0.05)
num_runs = st.sidebar.slider("Number of experimental runs", 1, 20, 10, 1)

# Helper Functions
edu_map = {
    'No Formal quals': 0,
    'Lower than A level': 1,
    'A level or equivalent': 2,
    'HE qualification: below degree': 3,
    'HE qualification: degree or above': 4
}

@st.cache_data
def load_and_process_data(student_info_file, student_vle_file, student_assess_file, module, presentation, split_ratio):
    """Load and preprocess the OULAD dataset"""
    studentInfo = pd.read_csv(student_info_file)
    studentVle = pd.read_csv(student_vle_file)
    studentAssess = pd.read_csv(student_assess_file)
    
    students = studentInfo[(studentInfo['code_module'] == module) & 
                          (studentInfo['code_presentation'] == presentation)]
    student_ids = students['id_student'].unique()
    vle_df = studentVle[studentVle['id_student'].isin(student_ids)]
    assess_df = studentAssess[studentAssess['id_student'].isin(student_ids)]
    
    # Train/Test split
    all_ids = list(student_ids)
    random.shuffle(all_ids)
    n_train = int(split_ratio * len(all_ids))
    train_ids = set(all_ids[:n_train])
    test_ids = set(all_ids[n_train:])
    
    return students, vle_df, assess_df, train_ids, test_ids

def build_W(students, vle_df, subset_ids):
    """Build learner feature vectors"""
    W = {}
    for _, row in students[students['id_student'].isin(subset_ids)].iterrows():
        sid = row['id_student']
        vle_sub = vle_df[vle_df['id_student'] == sid]
        W1 = vle_sub['sum_click'].sum()
        W2 = edu_map.get(row['highest_education'], 1)
        W3 = len(vle_sub['id_site'].unique())
        W[sid] = np.array([W1, W2, W3], dtype=float)
    return W

def build_paths(vle_df, ids):
    """Build learning paths"""
    paths = {}
    for sid, g in vle_df[vle_df['id_student'].isin(ids)].groupby('id_student'):
        seq = list(g.sort_values('date')['id_site'])
        paths[sid] = seq
    return paths

def build_scores(assess_df, ids):
    """Build academic scores"""
    s = {}
    for sid, g in assess_df[assess_df['id_student'].isin(ids)].groupby('id_student'):
        s[sid] = g['score'].max()
    return s

def compute_generic_scope(paths_train, scores_train, threshold=0.5):
    """Compute generic learning scope"""
    passing_ids = [sid for sid, sc in scores_train.items() if not np.isnan(sc) and sc >= 60]
    resource_counts = Counter()
    for sid in passing_ids:
        seq = set(paths_train.get(sid, []))
        for r in seq:
            resource_counts[r] += 1
    thresh = threshold * len(passing_ids)
    return {r for r, c in resource_counts.items() if c > thresh}

def compute_S_avg(paths_train, scores_train, generic_scope):
    """Compute global similarity scores"""
    S_global = defaultdict(list)
    for sid, seq in paths_train.items():
        if sid not in scores_train:
            continue
        s = scores_train[sid]
        seq = [x for x in seq if x in generic_scope]
        for a, b in zip(seq, seq[1:]):
            S_global[(a, b)].append(s)
    return {e: np.mean(v) for e, v in S_global.items()}

def pearson_sim(W, target_id):
    """Calculate Pearson similarity"""
    target = W[target_id]
    mean_t = target.mean()
    sims = {}
    for sid, v in W.items():
        if sid == target_id:
            sims[sid] = 1.0
            continue
        mean_v = v.mean()
        num = np.sum((target - mean_t) * (v - mean_v))
        den = np.sqrt(np.sum((target - mean_t)**2) * np.sum((v - mean_v)**2))
        sims[sid] = num / den if den > 0 else 0
    return sims

def personalized_S(S_avg, paths, sims):
    """Compute personalized similarity scores"""
    Sg = {}
    for e, base in S_avg.items():
        users = [sid for sid, seq in paths.items() if e in list(zip(seq, seq[1:]))]
        if not users:
            Sg[e] = base
            continue
        num = sum(sims[u] * base for u in users)
        den = sum(sims[u] for u in users)
        Sg[e] = num / den if den > 0 else base
    return Sg

def initialize_tau(nodes):
    return {(i, j): 0.01 for i in nodes for j in nodes if i != j}

def heuristic(Sg):
    return {e: Sg[e] / 100 for e in Sg}

def path_fitness(edges, Sg, hs, ht):
    gain = sum(Sg.get(e, 0) for e in edges)
    cost = len(edges)
    return hs * gain - ht * (cost ** 2)

def select_next(current, nodes, tau, eta, alpha, beta):
    cand = [n for n in nodes if n != current]
    vals = [(tau.get((current, j), 1e-6) ** alpha) * (eta.get((current, j), 1e-6) ** beta) for j in cand]
    denom = sum(vals)
    if denom == 0:
        return random.choice(cand)
    probs = [v / denom for v in vals]
    r = random.random()
    c = 0
    for j, p in zip(cand, probs):
        c += p
        if r <= c:
            return j
    return cand[-1]

def compute_VT(best_paths, nodes):
    counts = defaultdict(int)
    for p in best_paths:
        for e in p:
            counts[e] += 1
    tot = max(1, len(best_paths))
    return {(i, j): counts.get((i, j), 0) / tot for i in nodes for j in nodes if i != j}

def inject_pheromone(tau, VT_new, VT_prev, Sg, a_smooth):
    tau_new = tau.copy()
    VT_smooth = {}
    all_V = np.array(list(VT_new.values()))
    all_S = np.array(list(Sg.values()))
    minV, maxV = all_V.min(), all_V.max()
    minS, maxS = all_S.min(), all_S.max()
    for e, v in VT_new.items():
        prev = VT_prev.get(e, v)
        sm = a_smooth * v + (1 - a_smooth) * prev
        VT_smooth[e] = sm
        normV = (sm - minV) / (maxV - minV) if (maxV - minV) > 0 else 0
        normS = (Sg.get(e, 0) - minS) / (maxS - minS) if (maxS - minS) > 0 else 0
        adjust = math.sin((math.pi / 2) * (normV - normS))
        tau_new[e] = max(1e-6, tau.get(e, 0) + adjust)
    return tau_new, VT_smooth

def run_optimizer(nodes, Sg, avg_K, params, use_seaco=True, Tins=20):
    """Main optimization function"""
    tau = initialize_tau(nodes)
    eta = heuristic(Sg)
    best_val = -1e9
    best_global = None
    best_hist = []
    VT_prev = {}
    fitness_hist = []
    pheromone_hist = []
    
    for t in range(1, params['Tmax'] + 1):
        best_iter_val = -1e9
        best_iter_path = None
        for m in range(params['M']):
            current = random.choice(nodes)
            edges = []
            for step in range(avg_K):
                nxt = select_next(current, nodes, tau, eta, params['alpha'], params['beta'])
                edges.append((current, nxt))
                current = nxt
            f = path_fitness(edges, Sg, params['hs'], params['ht'])
            if f > best_iter_val:
                best_iter_val = f
                best_iter_path = edges
        
        # Pheromone update
        for e in tau:
            tau[e] = params['rho'] * tau[e]
        for e in best_iter_path:
            tau[e] += params['Q'] * max(0, best_iter_val)
        
        fitness_hist.append(best_iter_val)
        pheromone_hist.append(sum(tau.values()))
        best_hist.append(best_iter_path)
        if len(best_hist) > 50:
            best_hist.pop(0)
        
        # SEACO injection
        if use_seaco and t % Tins == 0:
            VT_new = compute_VT(best_hist, nodes)
            tau, VT_prev = inject_pheromone(tau, VT_new, VT_prev, Sg, params['a_smooth'])
        
        if best_iter_val > best_val:
            best_val = best_iter_val
            best_global = best_iter_path
    
    return best_val, best_global, fitness_hist, pheromone_hist, tau

# Main Application
if uploaded_student_info and uploaded_student_vle and uploaded_student_assess:
    if st.sidebar.button("🚀 Load Data and Run Analysis", type="primary"):
        with st.spinner("Loading and processing data..."):
            try:
                # Load data
                students, vle_df, assess_df, train_ids, test_ids = load_and_process_data(
                    uploaded_student_info, uploaded_student_vle, uploaded_student_assess,
                    MODULE, PRESENTATION, train_test_split
                )
                
                st.session_state.data_loaded = True
                
                # Display dataset info
                col1, col2, col3 = st.columns(3)
                with col1:
                    st.metric("Total Students", len(train_ids) + len(test_ids))
                with col2:
                    st.metric("Training Set", len(train_ids))
                with col3:
                    st.metric("Test Set", len(test_ids))
                
                # Build features
                progress_bar = st.progress(0)
                status_text = st.empty()
                
                status_text.text("Building learner features...")
                progress_bar.progress(10)
                W_train = build_W(students, vle_df, train_ids)
                W_test = build_W(students, vle_df, test_ids)
                
                status_text.text("Building learning paths...")
                progress_bar.progress(20)
                paths_train = build_paths(vle_df, train_ids)
                paths_test = build_paths(vle_df, test_ids)
                
                status_text.text("Computing academic scores...")
                progress_bar.progress(30)
                scores_train = build_scores(assess_df, train_ids)
                scores_test = build_scores(assess_df, test_ids)
                
                status_text.text("Computing generic learning scope...")
                progress_bar.progress(40)
                generic_scope = compute_generic_scope(paths_train, scores_train)
                
                st.info(f"Generic scope size: {len(generic_scope)} resources")
                
                status_text.text("Computing similarity scores...")
                progress_bar.progress(50)
                S_avg = compute_S_avg(paths_train, scores_train, generic_scope)
                nodes = sorted({i for i, j in S_avg.keys()} | {j for i, j in S_avg.keys()})
                
                # Personalized similarity
                target_id = random.choice(list(W_train.keys()))
                sims = pearson_sim(W_train, target_id)
                Sg = personalized_S(S_avg, paths_train, sims)
                
                avg_K = int(np.round(np.mean([len(set(seq)) for seq in paths_test.values()])))
                
                # Run experiments
                params = {
                    'alpha': alpha, 'beta': beta, 'rho': rho, 'Q': Q,
                    'M': M, 'Tmax': Tmax, 'hs': hs, 'ht': ht, 'a_smooth': a_smooth
                }
                
                results = {}
                progress_step = 50 / (len(Tins_values) * num_runs * 2)
                current_progress = 50
                
                for Tins in Tins_values:
                    status_text.text(f"Running experiments for Tins={Tins}...")
                    aco_runs, seaco_runs = [], []
                    
                    for run in range(num_runs):
                        val_aco, path_aco, fit_aco, ph_aco, tau_aco = run_optimizer(
                            nodes, Sg, avg_K, params, use_seaco=False, Tins=Tins
                        )
                        aco_runs.append(fit_aco)
                        current_progress += progress_step
                        progress_bar.progress(min(int(current_progress), 95))
                        
                        val_sea, path_sea, fit_sea, ph_sea, tau_sea = run_optimizer(
                            nodes, Sg, avg_K, params, use_seaco=True, Tins=Tins
                        )
                        seaco_runs.append(fit_sea)
                        current_progress += progress_step
                        progress_bar.progress(min(int(current_progress), 95))
                    
                    avg_aco = np.mean(np.array(aco_runs), axis=0)
                    avg_seaco = np.mean(np.array(seaco_runs), axis=0)
                    
                    results[Tins] = {
                        "aco": {"val": val_aco, "fitness": avg_aco},
                        "seaco": {"val": val_sea, "fitness": avg_seaco, "path": path_sea}
                    }
                
                progress_bar.progress(100)
                status_text.text("Analysis complete!")
                time.sleep(1)
                status_text.empty()
                progress_bar.empty()
                
                st.session_state.results = results
                st.session_state.avg_K = avg_K
                st.session_state.Sg = Sg
                st.session_state.paths_test = paths_test
                st.session_state.generic_scope = generic_scope
                
                st.success("✅ Data loaded and analysis completed successfully!")
                
            except Exception as e:
                st.error(f"Error: {str(e)}")
                st.stop()

# Display Results
if st.session_state.data_loaded and st.session_state.results:
    st.header("📊 Results & Visualizations")
    
    results = st.session_state.results
    
    # Tabs for different visualizations
    tab1, tab2, tab3, tab4 = st.tabs(["📈 Performance Comparison", "🔄 Convergence Analysis", 
                                       "📉 Improvement Metrics", "🎯 Recommended Path"])
    
    with tab1:
        st.subheader("ACO vs SEACO Objective Comparison")
        
        Tins_vals = list(results.keys())
        aco_vals = [results[t]["aco"]["val"] for t in Tins_vals]
        seaco_vals = [results[t]["seaco"]["val"] for t in Tins_vals]
        
        fig = go.Figure()
        fig.add_trace(go.Bar(x=[f"Tins={t}" for t in Tins_vals], y=aco_vals, 
                            name='ACO', marker_color='lightcoral'))
        fig.add_trace(go.Bar(x=[f"Tins={t}" for t in Tins_vals], y=seaco_vals, 
                            name='SEACO', marker_color='skyblue'))
        
        fig.update_layout(
            title="Best Objective Values by Injection Iteration",
            xaxis_title="Injection Iteration (Tins)",
            yaxis_title="Best Objective Value (E)",
            barmode='group',
            height=500
        )
        st.plotly_chart(fig, use_container_width=True)
        
        # Metrics
        col1, col2, col3 = st.columns(3)
        best_tins = max(Tins_vals, key=lambda t: results[t]["seaco"]["val"])
        with col1:
            st.metric("Best SEACO Performance", f"{results[best_tins]['seaco']['val']:.4f}", 
                     f"Tins={best_tins}")
        with col2:
            st.metric("Best ACO Performance", f"{results[best_tins]['aco']['val']:.4f}")
        with col3:
            improvement = ((results[best_tins]['seaco']['val'] - results[best_tins]['aco']['val']) / 
                          abs(results[best_tins]['aco']['val']) * 100)
            st.metric("SEACO Improvement", f"{improvement:.2f}%", delta_color="normal")
    
    with tab2:
        st.subheader("Convergence Curves")
        
        selected_tins = st.selectbox("Select Tins value", Tins_vals)
        
        fitness_aco = results[selected_tins]["aco"]["fitness"]
        fitness_seaco = results[selected_tins]["seaco"]["fitness"]
        
        fig = go.Figure()
        fig.add_trace(go.Scatter(y=fitness_aco, mode='lines', name='ACO',
                                line=dict(color='gray', width=2)))
        fig.add_trace(go.Scatter(y=fitness_seaco, mode='lines', name='SEACO',
                                line=dict(color='orange', width=2)))
        fig.add_vline(x=selected_tins, line_dash="dash", line_color="red",
                     annotation_text=f"Injection at {selected_tins}")
        
        fig.update_layout(
            title=f"Convergence Comparison (Tins={selected_tins}, averaged over {num_runs} runs)",
            xaxis_title="Iteration",
            yaxis_title="Objective Value (E)",
            height=500,
            hovermode='x unified'
        )
        st.plotly_chart(fig, use_container_width=True)  
    
    with tab3:
        st.subheader("Improvement Analysis")
        
        improvements = [(seaco_vals[i] - aco_vals[i]) / abs(aco_vals[i]) * 100 
                       for i in range(len(aco_vals))]
        
        fig = go.Figure()
        fig.add_trace(go.Scatter(x=Tins_vals, y=improvements, mode='lines+markers',
                                line=dict(color='purple', width=3),
                                marker=dict(size=10)))
        fig.update_layout(
            title="SEACO Improvement (%) over ACO",
            xaxis_title="Injection Iteration (Tins)",
            yaxis_title="Improvement (%)",
            height=400
        )
        st.plotly_chart(fig, use_container_width=True)
        
        # Summary statistics
        st.write("### Summary Statistics")
        summary_df = pd.DataFrame({
            'Tins': Tins_vals,
            'ACO Objective': aco_vals,
            'SEACO Objective': seaco_vals,
            'Improvement (%)': improvements
        })
        st.dataframe(summary_df.style.highlight_max(axis=0, subset=['SEACO Objective', 'Improvement (%)']),
                    use_container_width=True)
    
    with tab4:
        st.subheader("Recommended Learning Path")
        
        final_tins = st.selectbox("Select configuration", Tins_vals, 
                                 index=len(Tins_vals)-1, key='path_tins')
        
        rec_path = results[final_tins]["seaco"]["path"]
        
        col1, col2 = st.columns([2, 1])
        
        with col1:
            st.write("### Optimal Learning Sequence")
            path_resources = [edge[0] for edge in rec_path] + [rec_path[-1][1]]
            
            # Display as a flow
            for i, resource in enumerate(path_resources[:10]):  # Show first 10
                st.write(f"**Step {i+1}:** Resource ID {resource}")
                if i < len(path_resources) - 1:
                    st.write("↓")
            
            if len(path_resources) > 10:
                st.write(f"... and {len(path_resources) - 10} more steps")
        
        with col2:
            st.write("### Path Statistics")
            st.metric("Path Length", len(rec_path))
            st.metric("Unique Resources", len(set([e[0] for e in rec_path] + [e[1] for e in rec_path])))
            st.metric("Objective Value", f"{results[final_tins]['seaco']['val']:.4f}")
            
            # Test set comparison
            actual_objs = []
            for sid, seq in st.session_state.paths_test.items():
                seq = [r for r in seq if r in st.session_state.generic_scope]
                seq = seq[:st.session_state.avg_K + 1]
                edges = list(zip(seq, seq[1:])) if len(seq) > 1 else []
                if edges:
                    actual_objs.append(path_fitness(edges, st.session_state.Sg, hs, ht))
            
            avg_actual = np.nanmean(actual_objs)
            improvement_test = ((results[final_tins]["seaco"]["val"] - avg_actual) / 
                               abs(avg_actual) * 100) if avg_actual != 0 else 0
            
            st.metric("Avg Test Objective", f"{avg_actual:.4f}")
            st.metric("Improvement over Test", f"{improvement_test:.2f}%")

else:
    st.info("👆 Please upload the OULAD dataset files and configure parameters in the sidebar, then click 'Load Data and Run Analysis'")
    
    with st.expander("ℹ️ About this Application"):
        st.write("""
        ### SEACO Learning Path Recommender
        
        This application implements a **Saltatory Evolution Ant Colony Optimization (SEACO)** algorithm 
        for personalized learning path recommendations using the **Open University Learning Analytics Dataset (OULAD)**.
        
        #### Key Features:
        - **Personalized Recommendations**: Uses learner similarity to customize learning paths
        - **ACO vs SEACO Comparison**: Compares traditional ACO with self-adaptive enhancement
        - **Multiple Configurations**: Tests different injection iteration values (Tins)
        - **Comprehensive Visualization**: Interactive charts showing convergence and performance
        
        #### How to Use:
        1. Upload the three required CSV files from OULAD dataset
        2. Configure module/presentation codes and algorithm parameters
        3. Click "Load Data and Run Analysis"
        4. Explore results in different tabs
        
        #### Dataset Requirements:
        - `studentInfo.csv`: Student demographics and information
        - `studentVle.csv`: Virtual Learning Environment interactions
        - `studentAssessment.csv`: Assessment scores
        """)

# Footer
st.markdown("---")
st.markdown(
    "<div style='text-align: center; color: #666;'>Built with Streamlit | SEACO Algorithm for Personalized Learning</div>",
    unsafe_allow_html=True
)