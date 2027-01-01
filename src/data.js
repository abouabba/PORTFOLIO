const gh = 'https://github.com/'
export const LINKS = {
  email: 'bouabbadiabdessamad@gmail.com',
  github: gh + 'abouabba',
  linkedin: 'https://www.linkedin.com/in/abdessamad-bouabbadi-820000328/',
  cv: './Abdessamad_Bouabbadi_CV.pdf',
  moqaf: gh + 'M4rgs/ft_transcendence',
  webserv: gh + 'hajjiyoussef-dev/WebServ',
  minishell: gh + 'raynlamlaika/minishell-42',
  inception: gh + 'abouabba/Inception',
  cub3d: gh + 'abouabba/Cup_3D',
}

export const LAYERS = [
  { name: 'Interface', tools: 'React, Tailwind CSS', text: 'The part people touch. Moqaf has a dashboard for each kind of user, with charts, calendars, search and a layout that works on a phone.' },
  { name: 'Services', tools: 'Java, Spring Boot, REST', text: 'The part that decides. Behind the Moqaf gateway, each service does one job and checks a signed session before it answers.' },
  { name: 'Data', tools: 'PostgreSQL, MariaDB', text: 'The part that remembers. Each Moqaf service keeps its own PostgreSQL database, so each one can change on its own.' },
  { name: 'Containers', tools: 'Docker, Compose, NGINX', text: 'The part that ships. For Inception I wrote the Dockerfiles for NGINX, WordPress and MariaDB and joined them on one private network.' },
  { name: 'Core', tools: 'C, C++98, Unix', text: 'The part under everything. Processes, pipes, signals and sockets, learned by writing a shell and an HTTP server.' },
]

// What each Moqaf service does, from the project README
export const SERVICES = [
  ['auth', 'Sign-up, login, email verification, Google and 42 sign-in, and two-factor codes.'],
  ['worker', 'Worker profiles, location, availability and portfolios.'],
  ['company', 'Company profiles, projects, expenses, and analytics on spending and bookings.'],
  ['booking', 'The life of a booking, from request to completed, with photos of the job.'],
  ['customer', 'Customer profiles, addresses, preferences and favourite workers.'],
  ['chat', 'Stored conversations with live delivery over WebSockets.'],
  ['admin', 'Moderation, worker verification and platform reports.'],
]

export const USERS = [
  ['Customers', 'Find a verified worker on a map, compare profiles, book a time and chat before the job.'],
  ['Workers', 'Show their trade, set their free hours, collect bookings and follow what they earn.'],
  ['Companies', 'Open projects with a budget, book workers for them and see where the money goes.'],
  ['Admins', 'Check worker identities, moderate accounts and export reports as CSV or PDF.'],
]

export const SPECS = [
  ['Languages', 'C, C++, Java, JavaScript, SQL, Bash, HTML, CSS'],
  ['Frontend', 'React, Tailwind CSS, responsive interfaces'],
  ['Backend', 'Spring Boot, Node.js, REST APIs, WebSockets, layered architecture, microservices'],
  ['Systems', 'HTTP/1.1, sockets, CGI, I/O multiplexing, processes, threads'],
  ['Data', 'PostgreSQL, MariaDB'],
  ['Tools', 'Linux, Docker, Docker Compose, NGINX, Git, GitLab CI'],
  ['School', '1337 School, 42 Network, Khouribga. Joined November 2024, common core completed.'],
  ['Certificate', 'CodinGame, C programming, 2024'],
  ['Speaks', 'Arabic (native), English (B1), French (basic)'],
  ['Available', 'Now, for a 4 to 6 month internship, remote'],
]

// The dates come from the history of each repository
export const PATH = [
  ['2024', 'Baccalaureate, then a C programming certificate from CodinGame. In November I joined 1337, the 42 Network school in Khouribga.'],
  ['2025', 'C and Unix. A shell with one teammate, then a 3D engine with the same one.'],
  ['2026', 'C++, containers and the web. An HTTP server, a container setup, and Moqaf, which closed the common core.'],
  ['Now', 'Available now for a 4 to 6 month internship in a team that ships to real users.'],
]

export const DECISIONS = [
  ['A company only sees its own data', 'The company id comes from the signed session and never from the request. Every project and expense query carries it.'],
  ['Errors that help the interface', 'Expired session, wrong role, missing project and invalid field each get their own status and a message that the form can show.'],
  ['Other services can go down', 'The worker list comes from another service. If that one stops, the API answers with a clear 502 and the rest of the dashboard keeps working.'],
  ['One request for analytics', 'Bookings from one service and expenses from the company database are merged on the server, with the date range capped at 366 days.'],
]

export const MORE = [
  ['Philosophers', 'Threads and mutexes in C', gh + 'abouabba/philo'],
  ['Push_swap', 'Sorting with two stacks', gh + 'abouabba/PUSH_SWAP'],
  ['Minitalk', 'Messages over Unix signals', gh + 'abouabba/MINITALK'],
  ['C++ modules', 'Ten modules, from classes to the STL', gh + 'abouabba/CPP_09'],
  ['Born2beRoot', 'Debian system administration', gh + 'abouabba/Born2beRoot'],
  ['Libft', 'My own C library', gh + 'abouabba/libft_42'],
]
