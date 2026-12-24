# AlgoVernova 3D

Interactive 3D Algorithm & Custom Code Visualizer built with **React**, **Vite**, **Tailwind CSS**, and **Three.js (WebGL)**.

## Features
- **True 3D WebGL Stage (Three.js)**: Interactive 3D array bars and 3D graph/tree nodes with orbit/zoom camera controls, glowing state highlights, and Web Audio sound effects.
- **5 Selectable Visualization Modes** (four articulated characters and a character-free Normal mode):
  - **WebShift 3D** - original Blender-generated web-swinging athlete with fiber-optic visor.
  - **Robot 3D** - an original autonomous scanner with metallic armor, a teal visor, articulated joints, magnetic swap paths and glowing graph markers.
  - **Cat 3D** - orange tabby with real shell-fur, slit-pupil eyes, whiskers, tapered tail. *Paw-Bat*: pounces and swats bars past each other along the floor; they tumble and wobble. Graphs: high leaps, leaves paw prints.
  - **Dog 3D** - procedural beagle with a short coat, floppy ears, panting tongue, collar, plume tail. *Nose-Plow & Fetch*: bulldozes one bar with its snout (dust puffs) while the other bounds over it. Graphs: gallops along edges, buries bones.
  - **Normal (default)**: Clean glowing 3D pointer cones for focused learning and projectors.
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

Normal opens by default. Shared links preserve the selected character. The cat and dog are built procedurally in Three.js when selected. Neither loads a third-party model.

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

## v4.0 release
- 70 library algorithms with implementation-specific time/auxiliary-space explanations, cases and measured trace-step/call-depth indicators.
- Custom C, Java and Python source analysis uses exact starter matches and conservative AST estimates; unknown or data-dependent cases are labeled for manual review. This is an educational interpreter for a documented language subset, not a general compiler or exact Big-O solver. Arithmetic assumes fixed-width constant-cost operations.
- Animated, responsive program-dependent backgrounds (network geometry, dynamic bars, matrices, orbital digits, recursion waves), including reduced-motion and hidden-tab handling.
- Number programs show labeled digit tiles, actual intermediate arithmetic and exact source registers. Normal visualization mode and a 0.5×–3× playback range. Mobile reading order is code, visualization and live variables; custom code comes before its execution view. Touch devices scroll the page by default; use Rotate 3D to enable orbit controls.
- Custom tracing is isolated in a dedicated worker, with an 8-second watchdog, existing recursion and trace limits, and source/input size limits. Custom share links store the last executed source code and input in the URL fragment instead of the server-visible query string — only share code you intend others to see.
- Vite 6.4.6 pinned; run `npm audit` again before each release. Use Node 20.19+ or Node 22/24 LTS.

### Build and verify
```sh
npm ci
npm test
npm run build
npm run preview
```
Deploy **dist/** to a static host such as Cloudflare Pages or Vercel. Build command: `npm run build`; output directory: `dist`. Never expose the development server to the public internet.

### Commercial release checklist
Before charging customers, verify device/browser compatibility (including WebGL and touch), accessibility, asset ownership and distribution rights, and any privacy/legal policies appropriate to your market. The four actor GLBs are generated by the included Blender scripts without imported models or images. Remove the obsolete cat.png and dog.png if retained from previous releases. This is a front-end product with local tracing, not a hosted subscription/payment/account system. Add authentication, payment, license delivery and support separately if your sales model needs them.

## Commercial release

WebShift replaces the earlier branded hero model; the legacy skin ID remains compatible. Verify project branding and third-party dependency notices before distribution or sale. The automated test suite and build are release checks, not a legal clearance or independent security audit.

## V5.1 actor assets and safe custom execution

All four actor meshes originate from `tools/build_magnogrip.py` and `tools/build_original_actors.py`. Copy the four supplied GLB assets into `public/actors/`. Blender is needed only to regenerate assets, not to run the website. The previous PNG character references are unused and are removed from this release.

Custom execution uses a bounded worker-based interpreter for documented C, Java and Python subsets. It is not CPython, javac or a native C compiler. Common list operations, sum, sorted, finite Python decimals, single-value Python input from Test Input, and the other listed helpers are now available; unsupported syntax receives a diagnostic. An uninitialized variable is an actual programming error. Never execute arbitrary submitted native code on a public server without process isolation, filesystem/network isolation, resource limits and a separate execution service. The browser-only project does not provide that service.

Computed variables and explicit return values appear in a separate green WebGL register, not as extra members of the input array. On devices without WebGL, the separate accessible result summary remains available.

The models have procedural textures and articulated pivots rather than full skeletal skinning; visual quality and performance still require testing across target devices.
