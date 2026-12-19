# AlgoVernova 3D

Interactive 3D Algorithm & Custom Code Visualizer built with **React**, **Vite**, **Tailwind CSS**, and **Three.js (WebGL)**.

## Features
- **True 3D WebGL Stage (Three.js)**: Interactive 3D array bars and 3D graph/tree nodes with orbit/zoom camera controls, glowing state highlights, and Web Audio sound effects.
- **4 Selectable 3D Characters** (v3: realistic procedural models, each with its own unique way of modifying the data):
  - **Spider-Man 3D** - sculpted athletic body, web-pattern suit with bump map, iconic lenses, fingered hands, boots. *Web-Zip*: bars are cocooned in silk, hoisted through the air and spun across to swap. Graphs: swings on silk node to node, leaving web rings.
  - **Cat 3D** - orange tabby with real shell-fur, slit-pupil eyes, whiskers, tapered tail. *Paw-Bat*: pounces and swats bars past each other along the floor; they tumble and wobble. Graphs: high leaps, leaves paw prints.
  - **Dog 3D** - procedural beagle with a short coat, floppy ears, panting tongue, collar, plume tail. *Nose-Plow & Fetch*: bulldozes one bar with its snout (dust puffs) while the other bounds over it. Graphs: gallops along edges, buries bones.
  - **Exam Mode 3D (default)**: Clean glowing 3D pointer cones for lab exams and projectors.
- **70 Built-in College & DSA Algorithms** (C, Java, Python with line-by-line highlighting, Time/Space complexity badges, Exam/Viva concept notes, Live Variable Watch, and Dry Run Trace Table):
  - **Basics**: Bubble Sort, Swap Two Numbers (no temp), Sum of Digits & Reverse, Armstrong Number, Fast Exponentiation, Count Vowels & Consonants, Reverse Array, Palindrome Check, Max & Second Max, Prime Check, Euclidean GCD, Factorial, Fibonacci, Prefix Sum
  - **Data Structures**: Stack, Queue, Singly Linked List (3D), Binary Search Tree (3D)
  - **Arrays & Searching**: Linear Search, Binary Search, Sliding Window, Two Pointers, Kadane's Algorithm, Move Zeros, Rotate Array by K, Remove Duplicates
  - **Sorting & Divide-and-Conquer**: Bubble Sort, Selection Sort, Insertion Sort, Counting Sort, Merge Sort, Quick Sort, Comb Sort
  - **Graphs & DP**: BFS, recursive and iterative DFS, connected components, bipartite check, topological sort (Kahn), Dijkstra, Bellman-Ford, Floyd-Warshall, Prim, Kruskal, point-to-point BFS and Dijkstra, minimax paths, graph diameter/radius/center, 0/1 Knapsack, longest increasing and decreasing subsequences, maximum sum increasing subsequence
  - **Trees** include preorder, inorder, postorder and level-order traversals, height and balance checks, node counts, sum, minimum and maximum.
  - **Matrices** include row-major and column-major traversal, diagonal and boundary sums, minimum and maximum.
- **Custom Code Tracer (C / Java / Python)**: Write or edit your own code in the browser and watch it execute step-by-step on the 3D stage with 18 starter templates, including editable BFS and recursive DFS in all three languages. Both traversals return the number of reachable nodes.

## Working with the student lab

Exam Mode opens by default. Shared links preserve the selected character. The cat and dog are built procedurally in Three.js when selected. Neither loads a third-party model.

- **Trees** accept up to nine distinct keys in insertion order. Each snippet assumes a tree node with a key, left child and right child. The tree is constructed before the traversal starts.
- **Matrices** accept rectangular inputs up to 8 × 8. Try `1,2,3;4,5,6`. Choose Matrix in Custom Code and pass the matrix, row count and column count to the entry function. The highlighted coordinates are zero-based. The tracer interprets the syntax described in Subset Rules, so general-purpose compiler features are unavailable.
- **Knapsack** takes weights, values and capacity. Each row adds an item, and each column represents a capacity. Blue indicates the skip source, purple indicates the take source, and gold marks the current cell. The final view traces one optimal selection in green.
- **Route programs** accept source and destination, for example `4 | 0-1:2,1-2:3,2-3:1,0-3:9 | 0 | 3` for weighted shortest path.

## Exploring graphs

Choose **Algorithm Library** or the algorithm name to search or filter by category. Select **Graphs** to browse the 15 graph algorithms. Use the timeline or left and right arrow keys to step through a trace. Space toggles playback when focus is outside an input or button.

- For undirected traversals, enter `6 | 0-1, 0-2, 1-3, 1-4, 2-4, 3-5, 4-5 | 0`. The last number selects the starting node.
- For topological sorting, enter `4 | 0-1, 0-2, 2-3`. Each edge goes from its first node to its second. The cycle preset shows why some inputs have no valid order.
- The traversal examples use adjacency matrices. Complexity badges count auxiliary space separately from the input matrix. The C snippets assume a matrix bound named `N`, and Java collections come from `java.util`.

Run `node --test` for the automated test suite.

## Local Development

```bash
npm install
npm run dev
```

## Deploy to Vercel

1. Push this folder to GitHub/GitLab or import directly in Vercel (`vercel` CLI).
2. Vercel auto-detects Vite (`vercel.json` is already included):
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`

## Deploy to Cloudflare Pages

1. Connect your repository in **Cloudflare Dashboard → Workers & Pages → Create → Pages**.
2. Use these build settings:
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
3. `public/_redirects` is already included for SPA routing.
