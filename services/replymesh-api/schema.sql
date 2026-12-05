create extension if not exists pgcrypto;

create table if not exists admin_users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  password_hash text not null,
  created_at timestamptz default now()
);

create table if not exists hero (
  id uuid primary key default gen_random_uuid(),
  title text not null default 'Create Marinho',
  subtitle text not null,
  portfolio_button_text text default 'Exibir Portfólio',
  resume_button_text text default 'Baixar Currículo',
  resume_url text,
  background_image text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists services (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  icon_url text,
  order_index integer default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  description text not null,
  long_description text,
  image_url text,
  gallery_images text[] default '{}',
  link text,
  featured boolean default false,
  order_index integer default 0,
  technologies text[] default '{}',
  features text[] default '{}',
  category text,
  year text,
  client text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists about (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  content text not null,
  profile_image text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists experience (
  id uuid primary key default gen_random_uuid(),
  company text not null,
  position text not null,
  period text not null,
  description text,
  order_index integer default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists stats (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  value text not null,
  order_index integer default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists tools (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  icon_url text,
  order_index integer default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists process (
  id uuid primary key default gen_random_uuid(),
  step_name text not null,
  description text not null,
  order_index integer default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists contact (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text,
  email text,
  whatsapp_link text,
  instagram text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists settings (
  id uuid primary key default gen_random_uuid(),
  footer_text text,
  instagram_url text,
  whatsapp_url text,
  github_url text,
  email text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text,
  message text not null,
  read boolean default false,
  created_at timestamptz default now()
);

insert into hero (title, subtitle, portfolio_button_text, resume_button_text)
select 'Create Marinho', 'Um programador especializado em desenvolver experiências digitais incríveis e dar vida a produtos online.', 'Exibir Portfólio', 'Baixar Currículo'
where not exists (select 1 from hero);

insert into services (title, description, order_index)
select * from (values
  ('Criação de Sites e Lojas Online', 'Desenvolvimento de sites e e-commerces otimizados para converter visitantes em clientes.', 1),
  ('Identidade Visual & Branding', 'Criação de identidades visuais únicas que comunicam a essência da sua marca.', 2),
  ('Design UI/UX', 'Interfaces intuitivas e experiências de usuário memoráveis.', 3),
  ('SEO e Otimização', 'Estratégias para melhorar o posicionamento nos motores de busca.', 4)
) as seed(title, description, order_index)
where not exists (select 1 from services);

insert into projects (slug, name, description, long_description, image_url, gallery_images, featured, order_index, category, year, client, technologies, features)
select * from (values
  ('maria-helena', 'Maria Helena', 'Site institucional da marca Maria Helena.', 'Desenvolvimento de plataforma digital completa com foco em experiência do usuário e performance otimizada.', '/maria.png', array['/maria.png','/maria1.png','/maria2.png'], true, 1, 'Website', '2025', 'Maria Helena', array['React','TypeScript','Tailwind CSS'], array['Design responsivo','Performance otimizada','Painel administrativo']),
  ('globale-viagens', 'Globale Viagens', 'Portal completo para agência de viagens.', 'Recriação completa do site da Globale Viagens usando tecnologias modernas, mantendo fidelidade ao design original.', '/gobaless.png', array['/gobaless.png','/globalesfull.png','/painelglobles.png'], true, 2, 'Website', '2025', 'Globale Viagens', array['React','TypeScript','PostgreSQL'], array['Design fiel','Painel admin','Páginas dinâmicas']),
  ('isabella-melo', 'Isabella Melo', 'Portfólio profissional para designer.', 'Criação de portfolio digital profissional com foco em apresentação de trabalhos e captação de clientes.', '/isa.png', array['/isa.png'], true, 3, 'Portfolio', '2025', 'Isabella Melo', array['React','Tailwind CSS'], array['Portfolio dinâmico','Formulário de contato','SEO otimizado']),
  ('prolight-rj', 'Prolight RJ', 'Site corporativo para empresa de iluminação.', 'Site corporativo moderno para apresentação de serviços e projetos.', '/prolight.png', array['/prolight.png','/prolight1.png','/prolight2.png'], true, 4, 'Website', '2025', 'Prolight RJ', array['React','Tailwind CSS'], array['Design responsivo','Galeria de projetos']),
  ('sy-produtora', 'Sy Produtora', 'Website para produtora audiovisual.', 'Website institucional para produtora audiovisual.', '/sy.png', array['/sy.png'], true, 5, 'Website', '2025', 'Sy Produtora', array['React','Vite'], array['Visual moderno','Contato rápido']),
  ('acuk-shop', 'Acuk Shop', 'E-commerce de moda e acessórios.', 'Loja virtual personalizada para venda de produtos online.', '/acuk1.png', array['/acuk1.png','/acuk12.png'], true, 6, 'E-commerce', '2025', 'Acuk Shop', array['React','E-commerce'], array['Catálogo online','Layout responsivo']),
  ('dr-gorila', 'Dr Gorila', 'Landing page institucional.', 'Landing page institucional para apresentação e captação de contatos.', '/dr1.jpg', array['/dr1.jpg'], false, 7, 'Landing Page', '2025', 'Dr Gorila', array['React'], array['Página rápida','Contato direto']),
  ('ead-dr-gorila', 'EAD Dr Gorila', 'Plataforma de ensino a distância.', 'Projeto de plataforma EAD para cursos online.', '/ead.jpg', array['/ead.jpg','/ead1.png','/eadpainel.png'], false, 8, 'Web App', '2025', 'EAD Dr Gorila', array['React','Node.js'], array['Área de cursos','Painel administrativo']),
  ('gb-loja', 'GB Loja', 'Loja virtual personalizada.', 'Loja virtual com identidade visual personalizada.', '/gbb.png', array['/gbb.png'], false, 9, 'E-commerce', '2025', 'GB Loja', array['React'], array['Loja online','Visual personalizado'])
) as seed(slug, name, description, long_description, image_url, gallery_images, featured, order_index, category, year, client, technologies, features)
where not exists (select 1 from projects);

insert into about (title, content)
select 'Programador especialista em converter problemas em experiências digitais intuitivas e estratégicas.', 'Sou um programador que ajuda marcas e empreendedores a criarem experiências digitais marcantes.'
where not exists (select 1 from about);

insert into experience (company, position, period, description, order_index)
select 'Freelance', 'Front-end Developer', '2022 - Atual', 'Desenvolvimento de sites e e-commerces personalizados.', 1
where not exists (select 1 from experience);

insert into stats (label, value, order_index)
select * from (values
  ('Anos de Experiência', '3+', 1),
  ('Projetos Concluídos', '25+', 2),
  ('Clientes Atendidos', '20+', 3)
) as seed(label, value, order_index)
where not exists (select 1 from stats);

insert into tools (name, order_index)
select * from (values
  ('React', 1), ('Next.js', 2), ('Figma', 3), ('WordPress', 4),
  ('PostgreSQL', 5), ('TailwindCSS', 6), ('Node.js', 7)
) as seed(name, order_index)
where not exists (select 1 from tools);

insert into process (step_name, description, order_index)
select * from (values
  ('Descobrir', 'Entendimento da necessidade e objetivo do cliente', 1),
  ('Planejar & Desenvolver', 'Criação do layout e desenvolvimento do projeto', 2),
  ('Entregar & Manter', 'Entrega final com suporte e melhorias contínuas', 3)
) as seed(step_name, description, order_index)
where not exists (select 1 from process);

insert into contact (title, subtitle, email, instagram)
select 'Vamos falar sobre o seu projeto?', 'Quer tirar sua ideia do papel? Entre em contato e vamos conversar!', 'marinho2v@gmail.com', '@createmarinho'
where not exists (select 1 from contact);

insert into settings (footer_text, email)
select '© 2026 Create Marinho — Todos os direitos reservados.', 'marinho2v@gmail.com'
where not exists (select 1 from settings);
