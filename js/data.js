// Everything the skill map knows about lives in this file.
//
// disciplines: the six groups skills belong to.
// projects:    things I built (or contributed to). `featured` ones have a write-up on the page.
//              `label` is an optional shorter name for the graph.
// skills:      `short` is an optional shorter name for the graph. `projects` lists the project ids that used the skill. That list is the evidence,
//              and it decides how big the dot is. `coursework: true` marks skills I learned in
//              class rather than in a project here. `everywhere: true` is for tools every repo uses.

export const person = {
  id: 'me',
  name: 'Piyush Sharma',
};

export const disciplines = [
  { id: 'lang', name: 'Languages' },
  { id: 'web', name: 'Web and 3D' },
  { id: 'cv', name: 'Vision and simulation' },
  { id: 'algo', name: 'Algorithms and robotics' },
  { id: 'backend', name: 'Backend' },
  { id: 'delivery', name: 'Delivery' },
];

export const projects = [
  {
    id: 'wildlife',
    name: 'Finding animals under the trees',
    label: 'Wildlife drone search',
    short: 'Drones search simulated forests for hidden animals. My M.Tech research.',
    live: 'https://piyush2924.github.io/NBV-Wildlife-Detection/',
    code: 'https://github.com/PiYuSh2924/NBV-Wildlife-Detection',
    featured: true,
  },
  {
    id: 'terrella',
    name: 'Terrella',
    short: 'The Earth live in 3D: sunlight, satellites, earthquakes and flight.',
    live: 'https://piyush2924.github.io/Interactive-3D-Map/',
    code: 'https://github.com/PiYuSh2924/Interactive-3D-Map',
    featured: true,
  },
  {
    id: 'reflex',
    name: 'Reflex Blade',
    short: 'An arcade game you play with your bare hands and a webcam.',
    live: 'https://piyush2924.github.io/reflex-blade/',
    code: 'https://github.com/PiYuSh2924/reflex-blade',
    featured: true,
  },
  {
    id: 'pathfinder',
    name: 'Pathfinder',
    short: 'Draw a map and watch six search algorithms race across it.',
    live: 'https://piyush2924.github.io/Path-Finding-Visualizer/',
    code: 'https://github.com/PiYuSh2924/Path-Finding-Visualizer',
    featured: true,
  },
  {
    id: 'playpause',
    name: 'Play-Pause',
    short: 'Music app: upload, search, like and play songs.',
    code: 'https://github.com/PiYuSh2924/Play-Pause',
  },
  {
    id: 'gqlreact',
    name: 'GraphQL-React',
    short: 'Apollo GraphQL server and React client in TypeScript.',
    code: 'https://github.com/PiYuSh2924/GraphQL-React',
  },
  {
    id: 'graphql',
    name: 'GraphQL servers',
    short: 'GraphQL in Node.js, first the basics, then with MongoDB.',
    code: 'https://github.com/PiYuSh2924/GraphQL',
  },
  {
    id: 'auth',
    name: 'Authentication backend',
    label: 'Auth backend',
    short: 'Express API with JWT login, admin roles, image and video uploads.',
    code: 'https://github.com/PiYuSh2924/Authentication-Backend',
    live: 'https://authentication-backend-lovat.vercel.app',
  },
  {
    id: 'shell',
    name: 'Shell scripting for DevOps',
    label: 'DevOps scripts',
    short: 'Scripts that automate deployment and day-to-day operations.',
    code: 'https://github.com/PiYuSh2924/Shell-Scripting-for-DevOps',
  },
  {
    id: 'metro',
    name: 'The Metro App',
    short: 'Shortest routes on the Delhi Metro with Dijkstra, BFS and DFS. I contributed to it.',
    code: 'https://github.com/PiYuSh2924/THE-METRO-APP',
    contributed: true,
  },
];

export const skills = [
  // Languages
  { id: 'python', name: 'Python', disc: 'lang', projects: ['wildlife'] },
  { id: 'javascript', name: 'JavaScript', disc: 'lang', projects: ['reflex', 'graphql', 'auth'] },
  { id: 'typescript', name: 'TypeScript', disc: 'lang', projects: ['terrella', 'pathfinder', 'playpause', 'gqlreact'] },
  { id: 'java', name: 'Java', disc: 'lang', projects: ['metro'], coursework: true },
  { id: 'cpp', name: 'C++', disc: 'lang', projects: [], coursework: true },
  { id: 'csharp', name: 'C#', disc: 'lang', projects: [], coursework: true },
  { id: 'sql', name: 'SQL', disc: 'lang', projects: ['playpause'] },

  // Web and 3D
  { id: 'react', name: 'React', disc: 'web', projects: ['terrella', 'pathfinder', 'gqlreact'] },
  { id: 'nextjs', name: 'Next.js', disc: 'web', projects: ['playpause'] },
  { id: 'threejs', name: 'three.js', disc: 'web', projects: ['wildlife'] },
  { id: 'maplibre', name: 'MapLibre GL', disc: 'web', projects: ['terrella'] },
  { id: 'canvas', name: 'Canvas 2D', disc: 'web', projects: ['reflex', 'pathfinder'] },
  { id: 'webgl', name: 'WebGL', disc: 'web', projects: ['terrella', 'wildlife'] },
  { id: 'webaudio', name: 'Web Audio', disc: 'web', projects: ['reflex'] },
  { id: 'tailwind', name: 'Tailwind CSS', disc: 'web', projects: ['playpause'] },
  { id: 'vite', name: 'Vite', disc: 'web', projects: ['terrella', 'pathfinder'] },
  { id: 'htmlcss', name: 'HTML and CSS', disc: 'web', projects: ['wildlife', 'terrella', 'reflex', 'pathfinder'] },

  // Vision and simulation
  { id: 'opencv', name: 'OpenCV', disc: 'cv', projects: ['wildlife'] },
  { id: 'mediapipe', name: 'MediaPipe', disc: 'cv', projects: ['reflex'] },
  { id: 'open3d', name: 'Open3D', disc: 'cv', projects: ['wildlife'] },
  { id: 'numpy', name: 'NumPy', disc: 'cv', projects: ['wildlife'] },
  { id: 'numba', name: 'Numba', disc: 'cv', projects: ['wildlife'] },
  { id: 'unity', name: 'Unity', disc: 'cv', projects: [], coursework: true },

  // Algorithms and robotics
  { id: 'graphsearch', name: 'Graph search (A*, Dijkstra, BFS, DFS)', short: 'Graph search', disc: 'algo', projects: ['pathfinder', 'metro'] },
  { id: 'nbv', name: 'Next-best-view planning', disc: 'algo', projects: ['wildlife'] },
  { id: 'belief', name: 'Probabilistic belief maps', short: 'Belief maps', disc: 'algo', projects: ['wildlife'] },
  { id: 'filtering', name: 'Signal filtering (One Euro)', short: 'Signal filtering', disc: 'algo', projects: ['reflex'] },

  // Backend
  { id: 'node', name: 'Node.js', disc: 'backend', projects: ['graphql', 'gqlreact', 'auth'] },
  { id: 'express', name: 'Express', disc: 'backend', projects: ['auth'] },
  { id: 'graphqlskill', name: 'GraphQL', disc: 'backend', projects: ['graphql', 'gqlreact'] },
  { id: 'apollo', name: 'Apollo', disc: 'backend', projects: ['gqlreact'] },
  { id: 'mongodb', name: 'MongoDB', disc: 'backend', projects: ['graphql', 'gqlreact', 'auth'] },
  { id: 'mysql', name: 'MySQL', disc: 'backend', projects: [], coursework: true },
  { id: 'supabase', name: 'Supabase', disc: 'backend', projects: ['playpause'] },
  { id: 'jwt', name: 'JWT authentication', disc: 'backend', projects: ['auth'] },
  { id: 'stripe', name: 'Stripe', disc: 'backend', projects: ['playpause'] },

  // Delivery
  { id: 'git', name: 'Git', disc: 'delivery', projects: [], everywhere: true },
  { id: 'actions', name: 'GitHub Actions CI', disc: 'delivery', projects: ['wildlife', 'terrella', 'reflex', 'pathfinder'] },
  { id: 'testing', name: 'Automated testing', disc: 'delivery', projects: ['wildlife', 'terrella', 'reflex', 'pathfinder'] },
  { id: 'shellscript', name: 'Shell scripting', disc: 'delivery', projects: ['shell'] },
  { id: 'pages', name: 'GitHub Pages', disc: 'delivery', projects: ['wildlife', 'terrella', 'reflex', 'pathfinder'] },
];
