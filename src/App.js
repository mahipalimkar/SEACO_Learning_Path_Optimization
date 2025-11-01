import React, { useState, useEffect, useRef } from "react";
import {
  Play,
  Settings,
  BookOpen,
  TrendingUp,
  Clock,
  Award,
  Pause,
  RotateCcw,
} from "lucide-react";

const SEACOLearningPath = () => {
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [results, setResults] = useState(null);
  const [visualization, setVisualization] = useState(null);
  const [currentIteration, setCurrentIteration] = useState(0);
  const canvasRef = useRef(null);
  const animationRef = useRef(null);

  const [config, setConfig] = useState({
    numAnts: 50,
    alpha: 1,
    beta: 5,
    rho: 0.1,
    Q: 0.1,
    maxIterations: 100,
    tIns: 20,
    hs: 0.5,
    ht: 0.5,
    numResources: 8,
    visualizationSpeed: 50,
  });

  const styles = {
    container: {
      minHeight: "100vh",
      background: "linear-gradient(to bottom right, #EBF4FF, #E0E7FF)",
      padding: "24px",
    },
    mainCard: {
      maxWidth: "1400px",
      margin: "0 auto",
      background: "white",
      borderRadius: "12px",
      boxShadow: "0 4px 6px rgba(0,0,0,0.1)",
      padding: "32px",
      marginBottom: "24px",
    },
    header: {
      display: "flex",
      alignItems: "center",
      gap: "12px",
      marginBottom: "24px",
    },
    title: {
      fontSize: "30px",
      fontWeight: "bold",
      color: "#1F2937",
      margin: 0,
    },
    subtitle: {
      color: "#6B7280",
      marginBottom: "24px",
    },
    configPanel: {
      background: "#F9FAFB",
      borderRadius: "8px",
      padding: "24px",
      marginBottom: "24px",
    },
    configHeader: {
      display: "flex",
      alignItems: "center",
      gap: "8px",
      marginBottom: "16px",
    },
    configTitle: {
      fontSize: "20px",
      fontWeight: "600",
      color: "#1F2937",
      margin: 0,
    },
    gridContainer: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
      gap: "16px",
    },
    inputGroup: {
      marginBottom: "8px",
    },
    label: {
      display: "block",
      fontSize: "14px",
      fontWeight: "500",
      color: "#374151",
      marginBottom: "4px",
    },
    input: {
      width: "100%",
      padding: "8px 12px",
      border: "1px solid #D1D5DB",
      borderRadius: "6px",
      fontSize: "14px",
    },
    buttonContainer: {
      display: "flex",
      gap: "12px",
    },
    button: {
      flex: 1,
      background: "#4F46E5",
      color: "white",
      fontWeight: "600",
      padding: "12px 24px",
      borderRadius: "8px",
      border: "none",
      cursor: "pointer",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: "8px",
      fontSize: "16px",
      transition: "background 0.2s",
    },
    buttonSecondary: {
      background: "#6B7280",
    },
    buttonDisabled: {
      background: "#9CA3AF",
      cursor: "not-allowed",
    },
    canvasContainer: {
      background: "white",
      borderRadius: "8px",
      boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
      padding: "24px",
      marginBottom: "24px",
    },
    canvas: {
      border: "2px solid #E5E7EB",
      borderRadius: "8px",
      width: "100%",
      background: "#FAFAFA",
    },
    statsGrid: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
      gap: "16px",
      marginBottom: "24px",
    },
    statCard: {
      background: "white",
      borderRadius: "8px",
      boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
      padding: "24px",
    },
    statHeader: {
      display: "flex",
      alignItems: "center",
      gap: "8px",
      marginBottom: "8px",
    },
    statTitle: {
      fontWeight: "600",
      color: "#374151",
      fontSize: "14px",
    },
    statValue: {
      fontSize: "24px",
      fontWeight: "bold",
      color: "#111827",
    },
    iterationInfo: {
      textAlign: "center",
      fontSize: "18px",
      fontWeight: "600",
      color: "#4F46E5",
      marginBottom: "16px",
    },
    legend: {
      display: "flex",
      gap: "20px",
      justifyContent: "center",
      marginTop: "16px",
      flexWrap: "wrap",
    },
    legendItem: {
      display: "flex",
      alignItems: "center",
      gap: "8px",
    },
    legendColor: {
      width: "20px",
      height: "20px",
      borderRadius: "50%",
    },
  };

  const generateLearningResources = (n) => {
    const resources = [];
    const topics = [
      "Introduction",
      "Basics",
      "Intermediate",
      "Advanced",
      "Practice",
      "Quiz",
      "Project",
      "Review",
      "Deep Dive",
      "Application",
    ];
    for (let i = 0; i < n; i++) {
      resources.push({
        id: i,
        name: `${topics[i % topics.length]} ${
          Math.floor(i / topics.length) + 1
        }`,
        difficulty: Math.random() * 5 + 1,
      });
    }
    return resources;
  };

  const initializePheromoneMatrix = (n, initialConcentration = 0.1) => {
    const matrix = [];
    for (let i = 0; i < n; i++) {
      matrix[i] = [];
      for (let j = 0; j < n; j++) {
        matrix[i][j] = i !== j ? initialConcentration : 0;
      }
    }
    return matrix;
  };

  const initializeWeightMatrix = (n) => {
    const matrix = [];
    for (let i = 0; i < n; i++) {
      matrix[i] = [];
      for (let j = 0; j < n; j++) {
        if (i !== j) {
          matrix[i][j] = Math.random() * 80 + 20;
        } else {
          matrix[i][j] = 0;
        }
      }
    }
    return matrix;
  };

  const calculateHeuristic = (weights) => {
    return weights.map((row) => row.map((w) => w / 100));
  };

  const calculateProbability = (
    pheromones,
    heuristics,
    current,
    allowed,
    alpha,
    beta
  ) => {
    const probabilities = [];
    let sum = 0;

    for (let i = 0; i < allowed.length; i++) {
      if (allowed[i]) {
        const tau = Math.pow(pheromones[current][i], alpha);
        const eta = Math.pow(heuristics[current][i], beta);
        const value = tau * eta;
        probabilities[i] = value;
        sum += value;
      } else {
        probabilities[i] = 0;
      }
    }

    return probabilities.map((p) => (sum > 0 ? p / sum : 0));
  };

  const selectNext = (probabilities) => {
    const r = Math.random();
    let cumulative = 0;
    for (let i = 0; i < probabilities.length; i++) {
      cumulative += probabilities[i];
      if (r <= cumulative) {
        return i;
      }
    }
    return probabilities.length - 1;
  };

  const calculateFitness = (path, weights, hs, ht) => {
    let totalWeight = 0;
    for (let i = 0; i < path.length - 1; i++) {
      totalWeight += weights[path[i]][path[i + 1]];
    }

    const pathLength = path.length - 1;
    const performance = totalWeight;
    const efficiency = (hs * performance) / (ht * Math.pow(pathLength, 2));

    return efficiency;
  };

  const predictPheromoneEvolution = (
    pheromones,
    weights,
    historicalSolutions
  ) => {
    const n = pheromones.length;
    const predictedPheromones = JSON.parse(JSON.stringify(pheromones));

    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (i !== j) {
          let vTrend = 0;
          if (historicalSolutions.length > 0) {
            let count = 0;
            let sum = 0;
            for (const solution of historicalSolutions) {
              if (solution.path.includes(i) && solution.path.includes(j)) {
                const iIdx = solution.path.indexOf(i);
                const jIdx = solution.path.indexOf(j);
                if (Math.abs(iIdx - jIdx) === 1) {
                  sum += solution.fitness;
                  count++;
                }
              }
            }
            vTrend = count > 0 ? sum / count : 0;
          }

          const vNorm = vTrend / 100;
          const wNorm = weights[i][j] / 100;

          const adjustment = Math.sin((Math.PI / 2) * (vNorm - wNorm));
          predictedPheromones[i][j] = Math.max(
            0.01,
            pheromones[i][j] + adjustment * 0.1
          );
        }
      }
    }

    return predictedPheromones;
  };

  // Calculate node positions in a circle
  const calculateNodePositions = (numNodes, width, height) => {
    const positions = [];
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = Math.min(width, height) * 0.35;

    for (let i = 0; i < numNodes; i++) {
      const angle = (i * 2 * Math.PI) / numNodes - Math.PI / 2;
      positions.push({
        x: centerX + radius * Math.cos(angle),
        y: centerY + radius * Math.sin(angle),
      });
    }
    return positions;
  };

  // Draw the network visualization
  const drawVisualization = (canvas, vizData) => {
    if (!canvas || !vizData) return;

    const ctx = canvas.getContext("2d");
    const width = canvas.width;
    const height = canvas.height;

    // Clear canvas
    ctx.fillStyle = "#FAFAFA";
    ctx.fillRect(0, 0, width, height);

    const {
      resources,
      positions,
      pheromones,
      ants,
      bestPath,
      injectionOccurred,
    } = vizData;

    // Draw pheromone trails
    const maxPheromone = Math.max(...pheromones.flat());
    for (let i = 0; i < resources.length; i++) {
      for (let j = 0; j < resources.length; j++) {
        if (i !== j && pheromones[i][j] > 0) {
          const opacity = Math.min(pheromones[i][j] / maxPheromone, 1);
          ctx.strokeStyle = `rgba(79, 70, 229, ${opacity * 0.3})`;
          ctx.lineWidth = 1 + opacity * 3;
          ctx.beginPath();
          ctx.moveTo(positions[i].x, positions[i].y);
          ctx.lineTo(positions[j].x, positions[j].y);
          ctx.stroke();
        }
      }
    }

    // Draw best path so far
    if (bestPath && bestPath.length > 1) {
      ctx.strokeStyle = "#10B981";
      ctx.lineWidth = 4;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(positions[bestPath[0]].x, positions[bestPath[0]].y);
      for (let i = 1; i < bestPath.length; i++) {
        ctx.lineTo(positions[bestPath[i]].x, positions[bestPath[i]].y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Draw nodes (learning resources)
    resources.forEach((resource, idx) => {
      const pos = positions[idx];

      // Node circle
      ctx.fillStyle = injectionOccurred && idx === 0 ? "#F59E0B" : "#4F46E5";
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 25, 0, 2 * Math.PI);
      ctx.fill();

      // Node border
      ctx.strokeStyle = "white";
      ctx.lineWidth = 3;
      ctx.stroke();

      // Node label
      ctx.fillStyle = "white";
      ctx.font = "bold 14px Arial";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(idx.toString(), pos.x, pos.y);

      // Resource name
      ctx.fillStyle = "#374151";
      ctx.font = "11px Arial";
      ctx.fillText(resource.name, pos.x, pos.y + 40);
    });

    // Draw ants
    ants.forEach((ant, idx) => {
      const pos = positions[ant.currentNode];
      const antSize = 8;

      // Ant body
      ctx.fillStyle = ant.isExploring ? "#EF4444" : "#8B5CF6";
      ctx.beginPath();
      ctx.arc(
        pos.x + ((idx % 3) - 1) * 15,
        pos.y + ((Math.floor(idx / 3) % 3) - 1) * 15,
        antSize,
        0,
        2 * Math.PI
      );
      ctx.fill();

      // Ant border
      ctx.strokeStyle = "white";
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    // Draw injection indicator
    if (injectionOccurred) {
      ctx.fillStyle = "#F59E0B";
      ctx.font = "bold 16px Arial";
      ctx.textAlign = "center";
      ctx.fillText("⚡ SEACO Prediction Injected!", width / 2, 30);
    }
  };

  // Animation loop
  useEffect(() => {
    if (visualization && !isPaused) {
      const canvas = canvasRef.current;
      if (canvas) {
        drawVisualization(canvas, visualization);
      }
    }
  }, [visualization, isPaused]);

  const runSEACO = async () => {
    setIsRunning(true);
    setIsPaused(false);
    setCurrentIteration(0);
    setResults(null);

    // Wait for canvas to be available
    await new Promise((resolve) => setTimeout(resolve, 100));

    const canvas = canvasRef.current;
    if (!canvas) {
      console.error("Canvas not ready");
      setIsRunning(false);
      return;
    }

    const {
      numAnts,
      alpha,
      beta,
      rho,
      Q,
      maxIterations,
      tIns,
      hs,
      ht,
      numResources,
      visualizationSpeed,
    } = config;

    const resources = generateLearningResources(numResources);
    let pheromones = initializePheromoneMatrix(numResources);
    const weights = initializeWeightMatrix(numResources);
    const heuristics = calculateHeuristic(weights);

    const width = canvas.width;
    const height = canvas.height;
    const positions = calculateNodePositions(numResources, width, height);

    let bestPath = null;
    let bestFitness = -Infinity;
    const iterationBest = [];
    const historicalSolutions = [];
    let injectionOccurred = false;

    // Main iteration loop
    for (let iter = 0; iter < maxIterations; iter++) {
      if (isPaused) {
        await new Promise((resolve) => {
          const checkPause = setInterval(() => {
            if (!isPaused) {
              clearInterval(checkPause);
              resolve();
            }
          }, 100);
        });
      }

      setCurrentIteration(iter + 1);
      const iterationSolutions = [];

      // Visualize ants exploring
      const antVisualizations = [];

      for (let ant = 0; ant < numAnts; ant++) {
        const path = [0];
        const visited = new Array(numResources).fill(false);
        visited[0] = true;

        // Build path step by step
        while (path.length < numResources) {
          const current = path[path.length - 1];
          const allowed = visited.map((v) => !v);

          const probabilities = calculateProbability(
            pheromones,
            heuristics,
            current,
            allowed,
            alpha,
            beta
          );
          const next = selectNext(probabilities);

          path.push(next);
          visited[next] = true;

          // Update ant visualization
          antVisualizations[ant] = {
            currentNode: path[path.length - 1],
            path: [...path],
            isExploring: true,
          };

          // Periodically update visualization
          if (ant % 5 === 0) {
            setVisualization({
              resources,
              positions,
              pheromones: JSON.parse(JSON.stringify(pheromones)),
              ants: antVisualizations.filter((a) => a),
              bestPath,
              injectionOccurred,
            });
            await new Promise((resolve) =>
              setTimeout(resolve, visualizationSpeed)
            );
          }
        }

        const fitness = calculateFitness(path, weights, hs, ht);
        iterationSolutions.push({ path, fitness });
        historicalSolutions.push({ path, fitness });

        if (fitness > bestFitness) {
          bestFitness = fitness;
          bestPath = [...path];
        }

        antVisualizations[ant].isExploring = false;
      }

      // Update pheromones
      const newPheromones = pheromones.map((row) =>
        row.map((val) => val * rho)
      );

      for (const solution of iterationSolutions) {
        for (let i = 0; i < solution.path.length - 1; i++) {
          const from = solution.path[i];
          const to = solution.path[i + 1];
          newPheromones[from][to] += Q * solution.fitness;
        }
      }

      pheromones = newPheromones;

      // Inject optimal path prediction model
      if (iter === tIns && historicalSolutions.length > 0) {
        pheromones = predictPheromoneEvolution(
          pheromones,
          weights,
          historicalSolutions
        );
        injectionOccurred = true;
      }

      iterationBest.push(bestFitness);

      // Update final visualization for this iteration
      setVisualization({
        resources,
        positions,
        pheromones: JSON.parse(JSON.stringify(pheromones)),
        ants: [],
        bestPath,
        injectionOccurred,
      });

      await new Promise((resolve) =>
        setTimeout(resolve, visualizationSpeed * 2)
      );
    }

    // Calculate final statistics
    const pathLength = bestPath.length;
    let totalPerformance = 0;
    for (let i = 0; i < bestPath.length - 1; i++) {
      totalPerformance += weights[bestPath[i]][bestPath[i + 1]];
    }
    const avgPerformance = totalPerformance / (pathLength - 1);

    setResults({
      bestPath: bestPath.map((idx) => resources[idx]),
      bestFitness,
      iterationBest,
      pathLength,
      avgPerformance,
      totalPerformance,
    });

    setIsRunning(false);
  };

  const togglePause = () => {
    setIsPaused(!isPaused);
  };

  const reset = () => {
    setIsRunning(false);
    setIsPaused(false);
    setResults(null);
    setVisualization(null);
    setCurrentIteration(0);
  };

  return (
    <div style={styles.container}>
      <div style={styles.mainCard}>
        <div style={styles.header}>
          <BookOpen size={32} color="#4F46E5" />
          <h1 style={styles.title}>SEACO Learning Path Recommender</h1>
        </div>

        <p style={styles.subtitle}>
          Personalized learning path recommendation using Saltatory Evolution
          Ant Colony Optimization
        </p>

        <div style={styles.configPanel}>
          <div style={styles.configHeader}>
            <Settings size={20} color="#374151" />
            <h2 style={styles.configTitle}>Algorithm Parameters</h2>
          </div>

          <div style={styles.gridContainer}>
            <div style={styles.inputGroup}>
              <label style={styles.label}>Number of Ants (M)</label>
              <input
                type="number"
                value={config.numAnts}
                onChange={(e) =>
                  setConfig({ ...config, numAnts: parseInt(e.target.value) })
                }
                style={styles.input}
                disabled={isRunning}
              />
            </div>

            <div style={styles.inputGroup}>
              <label style={styles.label}>Pheromone Factor (α)</label>
              <input
                type="number"
                step="0.1"
                value={config.alpha}
                onChange={(e) =>
                  setConfig({ ...config, alpha: parseFloat(e.target.value) })
                }
                style={styles.input}
                disabled={isRunning}
              />
            </div>

            <div style={styles.inputGroup}>
              <label style={styles.label}>Heuristic Factor (β)</label>
              <input
                type="number"
                step="0.1"
                value={config.beta}
                onChange={(e) =>
                  setConfig({ ...config, beta: parseFloat(e.target.value) })
                }
                style={styles.input}
                disabled={isRunning}
              />
            </div>

            <div style={styles.inputGroup}>
              <label style={styles.label}>Evaporation (ρ)</label>
              <input
                type="number"
                step="0.1"
                value={config.rho}
                onChange={(e) =>
                  setConfig({ ...config, rho: parseFloat(e.target.value) })
                }
                style={styles.input}
                disabled={isRunning}
              />
            </div>

            <div style={styles.inputGroup}>
              <label style={styles.label}>Max Iterations</label>
              <input
                type="number"
                value={config.maxIterations}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    maxIterations: parseInt(e.target.value),
                  })
                }
                style={styles.input}
                disabled={isRunning}
              />
            </div>

            <div style={styles.inputGroup}>
              <label style={styles.label}>
                Injection Time (T<sub>ins</sub>)
              </label>
              <input
                type="number"
                value={config.tIns}
                onChange={(e) =>
                  setConfig({ ...config, tIns: parseInt(e.target.value) })
                }
                style={styles.input}
                disabled={isRunning}
              />
            </div>

            <div style={styles.inputGroup}>
              <label style={styles.label}>
                Performance Weight (h<sub>s</sub>)
              </label>
              <input
                type="number"
                step="0.1"
                value={config.hs}
                onChange={(e) =>
                  setConfig({ ...config, hs: parseFloat(e.target.value) })
                }
                style={styles.input}
                disabled={isRunning}
              />
            </div>

            <div style={styles.inputGroup}>
              <label style={styles.label}>Learning Resources</label>
              <input
                type="number"
                value={config.numResources}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    numResources: parseInt(e.target.value),
                  })
                }
                style={styles.input}
                disabled={isRunning}
                min="5"
                max="12"
              />
            </div>

            <div style={styles.inputGroup}>
              <label style={styles.label}>Animation Speed (ms)</label>
              <input
                type="number"
                value={config.visualizationSpeed}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    visualizationSpeed: parseInt(e.target.value),
                  })
                }
                style={styles.input}
                disabled={isRunning}
                min="10"
                max="500"
              />
            </div>
          </div>
        </div>

        <div style={styles.buttonContainer}>
          <button
            onClick={runSEACO}
            disabled={isRunning}
            style={{
              ...styles.button,
              ...(isRunning ? styles.buttonDisabled : {}),
            }}
          >
            <Play size={20} />
            {isRunning ? "Running..." : "Run SEACO Algorithm"}
          </button>

          {isRunning && (
            <button
              onClick={togglePause}
              style={{ ...styles.button, ...styles.buttonSecondary }}
            >
              <Pause size={20} />
              {isPaused ? "Resume" : "Pause"}
            </button>
          )}

          <button
            onClick={reset}
            disabled={!isRunning && !results}
            style={{
              ...styles.button,
              ...styles.buttonSecondary,
              ...(!isRunning && !results ? styles.buttonDisabled : {}),
            }}
          >
            <RotateCcw size={20} />
            Reset
          </button>
        </div>
      </div>

      {/* Visualization Canvas */}
      {(isRunning || results) && (
        <div style={styles.canvasContainer}>
          <div style={styles.iterationInfo}>
            Iteration: {currentIteration} / {config.maxIterations}
            {currentIteration === config.tIns && " 🚀 SEACO Prediction Active!"}
          </div>

          <canvas
            ref={canvasRef}
            width={1200}
            height={600}
            style={styles.canvas}
          />

          <div style={styles.legend}>
            <div style={styles.legendItem}>
              <div
                style={{ ...styles.legendColor, background: "#4F46E5" }}
              ></div>
              <span>Learning Resources</span>
            </div>
            <div style={styles.legendItem}>
              <div
                style={{ ...styles.legendColor, background: "#EF4444" }}
              ></div>
              <span>Exploring Ants</span>
            </div>
            <div style={styles.legendItem}>
              <div
                style={{ ...styles.legendColor, background: "#8B5CF6" }}
              ></div>
              <span>Completed Ants</span>
            </div>
            <div style={styles.legendItem}>
              <div
                style={{
                  ...styles.legendColor,
                  background: "rgba(79, 70, 229, 0.3)",
                  border: "2px solid #4F46E5",
                }}
              ></div>
              <span>Pheromone Trails</span>
            </div>
            <div style={styles.legendItem}>
              <div
                style={{ width: "30px", height: "3px", background: "#10B981" }}
              ></div>
              <span>Best Path</span>
            </div>
            <div style={styles.legendItem}>
              <div
                style={{ ...styles.legendColor, background: "#F59E0B" }}
              ></div>
              <span>SEACO Injection</span>
            </div>
          </div>
        </div>
      )}

      {/* Results */}
      {results && (
        <>
          <div style={styles.statsGrid}>
            <div style={styles.statCard}>
              <div style={styles.statHeader}>
                <TrendingUp size={20} color="#10B981" />
                <h3 style={styles.statTitle}>Best Fitness</h3>
              </div>
              <p style={styles.statValue}>{results.bestFitness.toFixed(4)}</p>
            </div>

            <div style={styles.statCard}>
              <div style={styles.statHeader}>
                <Clock size={20} color="#3B82F6" />
                <h3 style={styles.statTitle}>Path Length</h3>
              </div>
              <p style={styles.statValue}>{results.pathLength}</p>
            </div>

            <div style={styles.statCard}>
              <div style={styles.statHeader}>
                <Award size={20} color="#8B5CF6" />
                <h3 style={styles.statTitle}>Avg Performance</h3>
              </div>
              <p style={styles.statValue}>
                {results.avgPerformance.toFixed(2)}
              </p>
            </div>

            <div style={styles.statCard}>
              <div style={styles.statHeader}>
                <Award size={20} color="#F59E0B" />
                <h3 style={styles.statTitle}>Total Performance</h3>
              </div>
              <p style={styles.statValue}>
                {results.totalPerformance.toFixed(2)}
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default SEACOLearningPath;
