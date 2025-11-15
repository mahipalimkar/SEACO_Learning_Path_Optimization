# 🎓 SEACO Learning Path Recommender

[![Streamlit](https://img.shields.io/badge/Streamlit-FF4B4B?style=for-square&logo=Streamlit&logoColor=white)](https://streamlit.io/)
[![Python](https://img.shields.io/badge/Python-3.8%2B-blue?style=for-square&logo=python&logoColor=white)](https://python.org)
[![License](https://img.shields.io/badge/License-MIT-green?style=for-square)](LICENSE)

A sophisticated web application that implements the **Saltatory Evolution Ant Colony Optimization (SEACO)** algorithm for personalized learning path recommendations using real educational data from the Open University Learning Analytics Dataset (OULAD).

## 📖 Overview

This project addresses the critical challenge of "information overload" and "learning lost" in online education by providing intelligent, personalized learning path recommendations. Traditional learning platforms often offer generic recommendations, but our solution leverages advanced optimization techniques to create customized learning sequences that adapt to individual learner characteristics.

### 🔬 Key Innovation

The core innovation is the **SEACO algorithm**, which enhances the traditional Ant Colony Optimization by:
- **Predictive pheromone evolution** using historical data mining
- **Domain knowledge injection** for optimal path prediction  
- **Reduced invalid search** in early algorithm stages
- **Faster convergence** and **higher solution quality**

## 🚀 Features

- **🧠 Intelligent Path Optimization**: Uses bio-inspired SEACO algorithm for optimal learning sequence generation
- **🎯 Personalized Recommendations**: Adapts to individual learner characteristics (education level, learning load, expected volume)
- **📊 Interactive Visualization**: Real-time comparison of ACO vs SEACO performance
- **⚡ Real-time Configuration**: User can experiment with different parameter values though the UI
- **📈 Performance Analytics**: Comprehensive metrics and convergence analysis
- **🎓 OULAD Integration**: Built on real educational data from Open University

## 🛠️ Installation

### Prerequisites

- Python 3.8 or higher
- pip (Python package manager)

### Step-by-Step Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/mahipalimkar/SEACO_Learning_Path_Optimization.git
   cd SEACO_Learning_Path_Optimization
2. **Create virtual environment and install required packages**
    ```bash
    python -m venv venv
    venv\Scripts\activate

    # Install required packages
    pip install -r requirements.txt

3. **Download the required csv files from the dataset folder**
4. **Run the application by starting the streamlit server**
    ```bash
    streamlit run seaco_with_ui.py
5. **You can now view your Streamlit app in your browser and see the results**