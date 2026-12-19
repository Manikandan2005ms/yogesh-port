// Profile and portfolio from https://yogeshwaranm.vercel.app/ and its linked résumé.
// Media paths are relative to public/ so the site can also run under a subfolder.
export const person = {
  name: 'Yogeshwaran M',
  role: 'Cloud & DevOps Intern',
  focus: 'AWS, Infrastructure as Code, CI/CD and automation',
  place: 'Elampillai, Salem, Tamil Nadu, India',
  email: 'yogeshwaranm2322006@gmail.com',
  phone: '+91 7603871116',
  linkedin: 'https://www.linkedin.com/in/yogeshwaran-m-7249582ba',
  github: 'https://github.com/YOGESHWARAN-FAF',
  resume: 'yogeshwaran-intern-resume.pdf',
  portrait: 'assets/yogeshwaran-BOuvshXe.jpeg',
  video: 'assets/hero_video-zjR0aJFm.mp4',
  summary: 'I build and automate cloud infrastructure with AWS, Terraform, Docker and CI/CD pipelines. I use Python, Bash and n8n to connect services and automate workflows. My interests include serverless architecture, networking, multi-agent systems and hardware prototyping. My goal is to become an AWS Solutions Architect.',
  availability: 'Available for immediate joining as a Cloud, DevOps or Infrastructure as Code intern.',
  languages: ['English', 'Tamil'],
  tools: ['Linux', 'AWS', 'Docker', 'Jenkins', 'Nginx', 'n8n', 'Terraform', 'Git & GitHub'],
  strengths: ['Problem Solving', 'Debugging', 'Team Collaboration', 'Continuous Learning', 'Technical Documentation'],
};

export const experience = [
  {
    id: 'emglitz', company: 'EMglitz', role: 'Web Developer Intern', dates: 'On-site · 2024', short: 'WEB 2024',
    points: [
      'I worked on a client project at EMglitz and built a Car Scrolling Showcase that animates car models as visitors scroll.',
      'I met with the client to gather requirements, refined the design with their feedback and delivered responsive frontend code across browsers.',
    ],
    tags: ['Frontend Development', 'Scroll Animation', 'Responsive UI', 'Cross-browser Testing'],
  },
  {
    id: 'deloitte', company: 'Deloitte Australia', sign: 'Deloitte', role: 'Technology Job Simulation', dates: 'Forage · 2024', short: 'SIM 2024',
    points: ['I completed the Deloitte Australia Technology Job Simulation through Forage.'],
  },
  {
    id: 'gemini', company: 'Google Gemini', role: 'Google Gemini Student Ambassador', dates: 'December 2025', short: 'DEC 2025',
    points: [
      'I represented Google Gemini at Mahendra Engineering College, explained generative AI models to student developers and organized technical bootcamps.',
      'The program helped me practice public speaking, technical leadership and community building while improving how I automate and coordinate workflows.',
    ],
    tags: ['Generative AI', 'Cloud Technologies', 'Public Speaking', 'Workflow Automation'],
    certificate: 'GSA_cert.jpeg',
  },
];

export const education = [
  { title: 'B.E. Electrical and Electronics Engineering', place: 'Mahendra Engineering College, Namakkal', dates: '2023 – 2027', note: 'Final year · CGPA 8.02' },
  { title: 'Higher Secondary Certificate (HSC)', place: 'Government Higher Secondary School (GHSS)', dates: '2023', note: '77%' },
];

export const skills = [
  {
    name: "Cloud Computing",
    color: "#ffb52e",
    items: ["AWS EC2", "AWS S3", "AWS IAM", "AWS VPC", "Route 53", "CloudWatch", "Auto Scaling", "Load Balancer", "AWS CLI", "Amazon RDS", "AWS Lambda", "AWS SNS", "AWS SQS", "EventBridge"],
  },
  {
    name: "IaC & DevOps",
    color: "#f2643d",
    items: ["Terraform", "Docker", "Jenkins", "GitHub Actions", "CI/CD Pipelines", "N8N Automation", "Automated Deployment", "Webhook Integration"],
  },
  {
    name: "Linux Administration",
    color: "#2fa8a0",
    items: ["Ubuntu", "Amazon Linux", "Cron Jobs", "User & Group Management", "File Permissions", "Package Management", "Process Monitoring", "Shell Commands"],
  },
  {
    name: "Networking",
    color: "#d9437a",
    items: ["IPv4 Networking", "CIDR Blocks", "TCP/IP Protocol", "DNS Configuration", "HTTP / HTTPS", "SSH Keys", "Public & Private Networks", "VPC Peering", "Subnetting"],
  },
  {
    name: "Development & APIs",
    color: "#5b78e0",
    items: ["Python Programming", "Bash Scripting", "API Integration", "JSON Processing", "Flask", "REST APIs", "JWT Authentication", "Session Management", "File Handling", "Refresh Tokens"],
  },
  {
    name: "Databases & Tools",
    color: "#7fae3a",
    items: ["Firebase DB", "SQL Queries", "Amazon RDS Config", "Git & GitHub", "Postman Testing", "Nginx Server", "Render Hosting", "Netlify", "Vercel"],
  },
];

export const projects = [
  {
    id: "farm",
    title: "Seed to Circuit",
    description: "An AI-based smart farming and agricultural recommendation platform. Detects plant diseases through image analysis, measures soil health, and provides precise crop and fertilizer recommendations to boost farm yields. The platform uses live NPK sensor readings for nutrient-based recommendations.",
    image: "seed_to_circuit_banner.png",
    skills: ["Python", "Flask", "Firebase Realtime DB", "Teachable Machine AI", "Responsive Frontend"],
    deployment: "Vercel & Render",
    hostLink: "https://render.com",
    stats: [["90%", "fertilizer recommendation accuracy"]],
  },
  {
    id: "verify",
    title: "AI Certificate Verification",
    description: "An intelligent security system that validates educational and professional credentials. Uses OCR to extract document text, feeds content into Gemini 2.0 Flash to verify details, and scans QR codes to authenticate issuer signatures. It cross-checks certificate IDs against the source.",
    image: "cert_verify_banner.png",
    skills: ["Gemini 2.0 Flash API", "Python", "Flask Backend", "OCR Engine", "QR Verification", "API Integrations"],
    deployment: "Render Cloud",
    hostLink: "https://render.com",
  },
  {
    id: "tasks",
    title: "Gen-Z SaaS Task Tracker",
    description: "A cloud-based dashboard designed to make productivity interactive. Engages users via gamification elements, point reward systems, leveling structures, and allows team collaborations to complete complex tasks efficiently.",
    image: "task_tracker_banner.png",
    skills: ["Node.js", "Firebase Firestore", "HTML5", "Vanilla CSS3", "Modern JavaScript", "AWS EC2 Hosting"],
    deployment: "AWS Infrastructure",
    hostLink: "https://aws.amazon.com",
  },
];

export const hackathons = [
  {
    title: "HackElite 2025",
    award: "1st Place (₹50,000)",
    text: "IEEE Sponsored National Level Hackathon Winner (Software Theme). Engineered generative AI workflows with RAG, custom REST APIs, and managed AWS EC2/S3 hosting pipelines.",
    images: ["hackathons/vect 1.jpg", "hackathons/vect 2.jpg", "hackathons/vect 3.jpg"],
    subtitle: "VCET College",
  },
  {
    title: "DEVSPARK'25",
    award: "1st Place (₹10,000)",
    text: "DevForge Hackathon AI/ML Track Winner at IEEE CS KPRIET. Programmed intelligent predictive analytics models in Python, executing API delivery and collaborative engineering sprints.",
    images: ["hackathons/kpr hackathon 1.jpg", "hackathons/kpr hackathon 2.jpg", "hackathons/kpr hackathon 3.jpg"],
  },
  {
    title: "SVCE Hackathon",
    award: "Runner-Up (₹10,000)",
    text: "National Level Hackathon Runner-Up at SVCE Sriperumbudur. Crafted a Smart Agriculture full-stack application integrating IoT hardware inputs, automated backend scripts, and cloud endpoints.",
    images: ["hackathons/svce 1.jpg", "hackathons/svce 2.jpg", "hackathons/svce 3.jpg"],
  },
  {
    title: "VIT Makeathon",
    award: "Top 10 Winner",
    text: "National Makeathon at VIT Katpadi. Handpicked as the only outside-campus team in the Top 10 Winners. Demonstrated full-stack AI integration and delivered a high-stakes team pitch.",
    images: ["hackathons/vit 1.jpeg", "hackathons/vit 2.jpeg", "hackathons/vit 3.jpeg"],
  },
  {
    title: "CATCH'25 Hackathon",
    award: "2nd Place (₹3,000)",
    text: "Captured 2nd Place in the CATCH'25 Hackathon. Programmed web services, set up relational databases, and hosted final client deliverables on AWS EC2 & S3 storage platforms.",
    images: ["hackathons/catch 1.jpg", "hackathons/catch 2.jpg", "hackathons/catch 3.jpg"],
  },
];

export const leadership = [
  {
    title: "IDEATHON 2K26",
    role: "Main Coordinator",
    text: "Appointed Main Coordinator for the Electric Intelligenz 2K26 Ideathon. Orchestrated event planning, coordinated team delegations, and managed schedules to deliver an impactful presentation platform.",
    images: ["leadership/idethon 1.jpg", "leadership/ideathon 2.jpg", "leadership/ideathon 3.jpg"],
  },
  {
    title: "Junior MCQ Contest",
    role: "Organizer & Coord",
    text: "Organized and hosted competitive MCQ events for junior students. Designed questions, coordinated venue bookings, and handled team interactions to foster basic technical interests.",
    images: ["leadership/mcq juniors new.jpeg", "leadership/mcq for juniers 2.jpeg", "leadership/mcq for juniers 3.jpeg"],
  },
  {
    title: "Technical Seminar",
    role: "Presenter",
    text: "Presented seminar talks on Java Networking basics and CCNA routing fundamentals. Handled tech demos, slide designs, and led active QA sessions to explain network stack internals.",
    images: ["leadership/ccna basic teaching 1.jpg", "leadership/ccna basic teaching 2.jpg", "leadership/ccna basic teaching 3.jpg"],
  },
  {
    title: "Senior MCQ Contest",
    role: "Main Coordinator",
    text: "Led operations as Main Coordinator for advanced MCQ competitions. Directed volunteers, solved technical issues, and drove administrative organization to ensure success.",
    images: ["leadership/mcq 1.jpg", "leadership/mcq 2.jpg", "leadership/mcq 3.jpg"],
  },
];

export const expos = [
  {
    title: "Synergy '25 – Project Expo",
    subtitle: "Government College of Engineering, Salem",
    award: "1st Place Winner",
    achievement: "Showcased custom engineering model. Managed technical diagrams presentation, discussed architectural specs with judges panel, and won 1st Place.",
    skills: ["Innovation", "Project Development", "Team Collaboration", "Technical Presentation", "Problem Solving"],
    images: ["expos/GCE 1.jpg", "expos/GCE 2.jpg", "expos/GCE 3.jpg"],
  },
  {
    title: "CATCH'25 Technical Competition",
    award: "1st Place Winner (₹5,000)",
    achievement: "Won 1st place in the technical development track. Created frontend interfaces, designed and tested custom backend REST APIs, and managed AWS hosting.",
    skills: ["Frontend Development", "Backend Development", "Database Management", "REST API Development", "API Testing", "AWS EC2 Hosting", "AWS S3 Hosting", "Deployment"],
    images: ["expos/CATCH TECHNICAL 1.jpg", "expos/CATCH TECHNICAL 2.jpg", "expos/CATCH TECHNICAL 3.jpg"],
  },
  {
    title: "IDEATHON 2025",
    subtitle: "National Energy Conservation Day",
    project: "Smart Space for Energy Conservation",
    award: "1st Place Winner",
    achievement: "Designed and engineered an IoT-based smart space model to monitor energy use, optimize active lighting, and automate power tracking systems.",
    skills: ["IoT", "Smart Automation", "Energy Monitoring Systems", "Innovation", "Sustainable Technology", "Team Collaboration"],
    images: ["expos/ideathon winner 1.jpg", "expos/ideathon winner 2.jpg", "expos/ideathon winner 3.jpg"],
  },
  {
    title: "IEI (NIRT) – Energy Conservation Project Demonstration",
    award: "3rd Place Winner",
    achievement: "Demonstrated custom energy conservation prototype to industrial evaluators. Presented renewable energy algorithms, system schematics, and wiring structures.",
    skills: ["Energy Conservation", "Project Demonstration", "Technical Presentation", "Renewable Energy", "Problem Solving"],
    images: ["expos/nirt 1.jpg", "expos/nirt 2.jpg"],
  },
  {
    title: "Sengundar Engineering College",
    award: "Best Innovation Award",
    achievement: "Recognized for the most innovative project at the college technical fest.",
  },
];

export const certifications = [
  { title: "AWS Certified Solutions Architect - Associate", issuer: "Amazon Web Services (AWS)", status: "Pursuing", code: "AWS-SAA", year: "2026" },
  { title: "AWS Certified Cloud Practitioner", issuer: "Amazon Web Services (AWS)", status: "Pursuing", code: "AWS-CLF", year: "2026" },
  { title: "AWS Solutions Architect Associate Course", issuer: "GeeksforGeeks", status: "Completed", code: "GFG-SAA", year: "2025" },
  { title: "AWS Cloud Practitioner Course", issuer: "GeeksforGeeks", status: "Completed", code: "GFG-CLF", year: "2025" },
  { title: "Python Fundamentals", issuer: "Infosys Springboard", status: "Completed", code: "INF-PY", year: "2024" },
  { title: "Technology Job Simulation", issuer: "Deloitte Australia (Forage)", status: "Completed", code: "FOR-DEL", year: "2024" },
  { title: "Web Developer Intern Certification", issuer: "EMglitz", status: "Completed", code: "EMG-WD", year: "2024" },
];

