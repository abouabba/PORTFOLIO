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
  { name: 'Interface', tools: 'React, Tailwind CSS', text: 'The part people touch. For Moqaf I built the company dashboard, where a company runs its projects, spending, bookings and worker search.' },
  { name: 'Services', tools: 'Java, Spring Boot, REST', text: 'The part that decides. I own the company service on Moqaf: profiles, projects, expenses and analytics, all behind signed sessions.' },
  { name: 'Data', tools: 'PostgreSQL, MariaDB', text: 'The part that remembers. Each Moqaf service keeps its own PostgreSQL database, so mine holds companies, projects and expenses and nothing else.' },
  { name: 'Containers', tools: 'Docker, Compose, NGINX', text: 'The part that ships. For Inception I wrote the Dockerfiles for NGINX, WordPress and MariaDB and joined them on one private network.' },
  { name: 'Core', tools: 'C, C++98, Unix', text: 'The part under everything. Processes, pipes, signals and sockets, learned by writing a shell and an HTTP server with teammates.' },
]

// From the project README: who owns which service
export const SERVICES = [
  { id: 'auth', owner: 'Shared', text: 'Sign-up, login, email verification, OAuth. I wrote the company sign-up and login flows.' },
  { id: 'worker', owner: 'tamounir', text: 'Worker profiles, location, availability and portfolios.' },
  { id: 'company', owner: 'My service', mine: true, text: 'Company profiles, projects, expenses, spending analytics and the dashboard that shows them.' },
  { id: 'booking', owner: 'tamounir', text: 'Booking lifecycle and booking photos.' },
  { id: 'customer', owner: 'yhajji', text: 'Customer profiles, addresses and favourites.' },
  { id: 'chat', owner: 'hrami', text: 'Stored conversations with live delivery over WebSockets.' },
  { id: 'admin', owner: 'hrami', text: 'Moderation, verification review and reports.' },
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
  ['Available', '4 to 6 month internship, remote'],
]

export const MORE = [
  ['Philosophers', 'Threads and mutexes in C', gh + 'abouabba/philo'],
  ['Push_swap', 'Sorting with two stacks', gh + 'abouabba/PUSH_SWAP'],
  ['Minitalk', 'Messages over Unix signals', gh + 'abouabba/MINITALK'],
  ['C++ modules', 'Ten modules, from classes to the STL', gh + 'abouabba/CPP_09'],
  ['Born2beRoot', 'Debian system administration', gh + 'abouabba/Born2beRoot'],
  ['Libft', 'My own C library', gh + 'abouabba/libft_42'],
]
