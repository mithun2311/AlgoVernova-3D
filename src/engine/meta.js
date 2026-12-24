// Concept notes for built-in algorithms; complexity is centralized in complexity.js.
import { getComplexity } from './complexity.js';
export const ALGO_META = {
  'Bubble Sort (early exit)': {
    time: 'O(n²)',
    space: 'O(1)',
    concept: 'Repeatedly swaps adjacent out-of-order pairs so larger values bubble to the end. Early-exit flag makes best case O(n).',
  },
  'Selection Sort': {
    time: 'O(n²)',
    space: 'O(1)',
    concept: 'Selects the minimum element from the unsorted suffix and swaps it into place. Performs at most n-1 swaps.',
  },
  'Insertion Sort': {
    time: 'O(n²)',
    space: 'O(1)',
    concept: 'Builds a sorted prefix one item at a time by shifting larger elements right. Very fast on nearly sorted arrays: O(n).',
  },
  'Counting Sort': {
    time: 'O(n + k)',
    space: 'O(n + k)',
    concept: 'Non-comparison sort that counts occurrences of each key in a frequency array, then places elements in sorted order.',
  },
  'Merge Sort': {
    time: 'O(n log n)',
    space: 'O(n)',
    concept: 'Divide-and-conquer: splits the array in half recursively and merges sorted halves stably.',
  },
  'Quick Sort': {
    time: 'O(n log n)',
    space: 'O(log n)',
    concept: 'Partitions around a pivot so smaller elements sit left and larger sit right, then recurses in-place.',
  },
  'Reverse Array': {
    time: 'O(n)',
    space: 'O(1)',
    concept: 'Uses two pointers (left & right) moving inward and swapping pairs until they meet.',
  },
  'Palindrome Check': {
    time: 'O(n)',
    space: 'O(1)',
    concept: 'Compares characters from both ends inward; stops immediately on the first mismatch.',
  },
  'Max and Second Max': {
    time: 'O(n)',
    space: 'O(1)',
    concept: 'Tracks largest and second-largest in a single pass without sorting.',
  },
  'Prime Check': {
    time: 'O(√n)',
    space: 'O(1)',
    concept: 'Tests divisibility only up to √n because any factor > √n pairs with a factor < √n.',
  },
  'Euclidean GCD': {
    time: 'O(log min(a,b))',
    space: 'O(1)',
    concept: 'Repeatedly replaces (a, b) with (b, a mod b) until remainder becomes 0.',
  },
  'Factorial': {
    time: 'O(n)',
    space: 'O(1)',
    concept: 'Multiplies integers from 1 to n iteratively (or recursively with O(n) stack space).',
  },
  'Fibonacci': {
    time: 'O(n)',
    space: 'O(1)',
    concept: 'Each term equals the sum of the previous two terms; iterative DP avoids exponential O(2ⁿ) recursion.',
  },
  'Prefix Sum': {
    time: 'O(n)',
    space: 'O(n)',
    concept: 'Precomputes running totals so any range sum [L..R] can be answered in O(1) time.',
  },
  'Swap Two Numbers (no temp)': {
    time: 'O(1)',
    space: 'O(1)',
    concept: 'Swaps two variables in-place using arithmetic or bitwise XOR without a temporary variable.',
  },
  'Sum of Digits & Reverse Number': {
    time: 'O(log₁₀ n)',
    space: 'O(1)',
    concept: 'Extracts the last digit with n % 10 and strips it with integer division n / 10 in a loop.',
  },
  'Armstrong Number Check': {
    time: 'O(log₁₀ n)',
    space: 'O(1)',
    concept: 'Checks if the sum of cubes (or d-th powers) of its digits equals the original number (e.g. 153 = 1³+5³+3³).',
  },
  'Power (Fast Exponentiation)': {
    time: 'O(log b)',
    space: 'O(1)',
    concept: 'Binary exponentiation squares the base and halves the exponent each step instead of multiplying b times.',
  },
  'Count Vowels & Consonants': {
    time: 'O(n)',
    space: 'O(1)',
    concept: 'Scans each character once and classifies alphabetic characters into vowels vs consonants.',
  },
  'Stack (push / pop / peek)': {
    time: 'O(1) / op',
    space: 'O(n)',
    concept: 'LIFO (Last-In, First-Out) linear structure with top pointer, overflow, and underflow guards.',
  },
  'Queue (enqueue / dequeue / peek)': {
    time: 'O(1) / op',
    space: 'O(n)',
    concept: 'FIFO (First-In, First-Out) linear structure with front and rear pointers.',
  },
  'Singly Linked List (Insert & Traverse)': {
    time: 'O(n)',
    space: 'O(n)',
    concept: 'Dynamic chain of nodes where each node stores data and a next pointer; insertion at head is O(1), traversal is O(n).',
  },
  'Binary Search Tree (Insert & Search)': {
    time: 'O(h)',
    space: 'O(n)',
    concept: 'Ordered binary tree: left subtree values < node < right subtree values, enabling O(log n) average search.',
  },
  'Sliding Window (max sum of k)': {
    time: 'O(n)',
    space: 'O(1)',
    concept: 'Maintains a fixed-size window sum by adding the entering element and subtracting the leaving element.',
  },
  'Linear Search': {
    time: 'O(n)',
    space: 'O(1)',
    concept: 'Checks elements sequentially from index 0; works on both unsorted and sorted arrays.',
  },
  'Binary Search': {
    time: 'O(log n)',
    space: 'O(1)',
    concept: 'Halves the search interval each step on a sorted array by comparing target with mid.',
  },
  'Two Pointers (pair with sum)': {
    time: 'O(n)',
    space: 'O(1)',
    concept: 'Moves left or right pointer inward on a sorted array based on whether current sum is too small or too large.',
  },
  "Kadane's Algorithm (Max Subarray)": {
    time: 'O(n)',
    space: 'O(1)',
    concept: 'Dynamic programming on arrays: at each index, either extend the current subarray or start fresh.',
  },
  'Move Zeros to End': {
    time: 'O(n)',
    space: 'O(1)',
    concept: 'Two-pointer compaction: swaps non-zero elements forward while preserving relative order.',
  },
  'Rotate Array by K': {
    time: 'O(n)',
    space: 'O(1)',
    concept: 'Reverses entire array, then reverses first k and remaining n-k elements in-place.',
  },
  'Remove Duplicates (Sorted)': {
    time: 'O(n)',
    space: 'O(1)',
    concept: 'Slow/fast two pointers overwrite duplicates in-place in a sorted array.',
  },
  'Iterative DFS (Stack)': {
    time: 'O(V²)', space: 'O(V)',
    concept: 'The stack replaces recursive calls. Each node scans one matrix row once, and the stack holds at most V nodes.',
  },
  'Connected Components (BFS)': {
    time: 'O(V²)', space: 'O(V)',
    concept: 'Each new BFS visits one entire component. Counting the starts gives the component count, including isolated nodes.',
  },
  'Bipartite Check (BFS)': {
    time: 'O(V²)', space: 'O(V)',
    concept: 'A graph is bipartite exactly when it has no odd cycle. Alternating colours along BFS levels exposes any conflict.',
  },
  'Topological Sort (Kahn’s Algorithm)': {
    time: 'O(V²)', space: 'O(V)',
    concept: 'A directed acyclic graph always has a node of indegree zero. Several ready nodes can yield different valid orders.',
  },
  'BFS (Breadth-First Search)': {
    time: 'O(V²)',
    space: 'O(V)',
    concept: 'A FIFO queue gives shortest paths in unweighted graphs. Scanning matrix rows costs O(V²) in the worst case. Adjacency lists reduce this to O(V + E).',
  },
  'DFS (Depth-First Search)': {
    time: 'O(V²)',
    space: 'O(V)',
    concept: 'Recursion explores each branch before backtracking. Scanning matrix rows costs O(V²) in the worst case, or O(V + E) with adjacency lists.',
  },
  'Dijkstra (shortest paths)': {
    time: 'O(V²)',
    space: 'O(V)',
    concept: 'Greedy shortest-path algorithm for non-negative edge weights using a linear scan and adjacency matrix.',
  },
  'Bellman-Ford': {
    time: 'O(V · E)',
    space: 'O(V)',
    concept: 'Relaxes all edges V-1 times; handles negative weights and detects negative cycles.',
  },
  'Floyd-Warshall (all pairs)': {
    time: 'O(V³)',
    space: 'O(V²)',
    concept: 'DP algorithm computing shortest paths between every pair of vertices via intermediate nodes k.',
  },
  'Prim (minimum spanning tree)': {
    time: 'O(E log V)',
    space: 'O(V)',
    concept: 'Grows an MST from a start vertex by greedily picking the minimum-weight edge crossing the cut.',
  },
  'Kruskal (minimum spanning tree)': {
    time: 'O(E log E)',
    space: 'O(V)',
    concept: 'Sorts edges by weight and adds them greedily if they do not form a cycle (Union-Find).',
  },
  '0/1 Knapsack (DP table)': {
    time: 'O(n · W)',
    space: 'O(n · W)',
    concept: '2D DP table choosing between taking or skipping each item without exceeding capacity W.',
  },
};

export function getAlgoMeta(name) {
  const concept = ALGO_META[name]?.concept || 'Step-by-step algorithm execution trace.';
  const { time, space } = getComplexity(name);
  return { time, space, concept };
}
