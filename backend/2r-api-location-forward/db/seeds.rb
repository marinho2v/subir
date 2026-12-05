if ActiveModel::Type::Boolean.new.cast(ENV["REPLYMESH_SINGLE_STORE"])
  slug = ENV.fetch("REPLYMESH_SINGLE_STORE_SLUG", "2r")
  store_name = ENV.fetch("REPLYMESH_SINGLE_STORE_NAME", "Lanches do 2R")
  admin_email = ENV.fetch("REPLYMESH_STORE_ADMIN_EMAIL", "admin@2r.local")
  admin_password = ENV.fetch("REPLYMESH_STORE_ADMIN_PASSWORD", "123456")
  responsible_name = ENV.fetch("REPLYMESH_STORE_RESPONSIBLE_NAME", "Administrador 2R")
  responsible_phone = ENV.fetch("REPLYMESH_STORE_RESPONSIBLE_PHONE", "21999999999")

  plan = Plan.find_or_initialize_by(slug: "single_store")
  plan.update!(
    name: "Loja unica",
    price_cents: 0,
    billing_cycle: "monthly",
    description: "Plano interno da versao loja unica.",
    features_json: ["Loja publica", "Painel da loja", "Pedidos", "PDV", "Mesas", "Caixa", "Motoboy"],
    status: "active"
  )

  company = Company.find_or_initialize_by(slug: slug)
  company.update!(
    name: store_name,
    **CompanyDomainService.attributes_for(slug),
    legal_name: ENV["REPLYMESH_STORE_LEGAL_NAME"],
    document_number: ENV["REPLYMESH_STORE_DOCUMENT_NUMBER"],
    responsible_name: responsible_name,
    responsible_phone: responsible_phone,
    responsible_email: admin_email,
    status: "active",
    plan_status: "active",
    monthly_price_cents: 0,
    free_period_days: 0,
    contract_type: "custom",
    timezone: "America/Sao_Paulo",
    default_locale: "pt-BR",
    origin: "import",
    commercial_status: "paid"
  )

  admin = User.find_or_initialize_by(email: admin_email)
  admin.update!(
    name: responsible_name,
    phone: responsible_phone,
    password: admin_password,
    global_role: "user",
    status: "active"
  )

  CompanyMember.find_or_initialize_by(company: company, user: admin).update!(
    role: "store_admin",
    status: "active"
  )

  Subscription.find_or_initialize_by(company: company, plan: plan).update!(
    status: "active",
    price_cents: 0,
    started_at: Time.current,
    current_period_start: Time.current,
    current_period_end: 1.year.from_now
  )

  Domain.find_or_initialize_by(company: company, domain: company.subdomain).update!(
    domain_type: "subdomain",
    status: "active",
    ssl_status: "active",
    is_primary: true
  )

  StoreSetting.find_or_initialize_by(company: company).update!(
    company_name: store_name,
    trade_name: store_name,
    store_name: store_name,
    logo_url: "/brand/2r-logo.png",
    whatsapp: responsible_phone,
    phone: responsible_phone,
    email: admin_email,
    primary_color: "#facc15",
    secondary_color: "#0b0b0d",
    whatsapp_mode: "manual",
    visual_template_id: StoreSetting::DEFAULT_VISUAL_TEMPLATE_ID,
    accepted_payment_methods: StoreSetting::DEFAULT_ACCEPTED_PAYMENT_METHODS,
    opening_hours: StoreSetting::DEFAULT_OPENING_HOURS,
    store_status: "open"
  )

  CompanyOnboardingService::DEFAULT_BUSINESS_HOURS.each do |attrs|
    BusinessHour.find_or_initialize_by(company: company, day_of_week: attrs[:day_of_week]).update!(attrs)
  end

  CompanyOnboardingService::DEFAULT_PAYMENT_METHODS.each do |attrs|
    PaymentMethod.find_or_initialize_by(company: company, method_type: attrs[:method_type]).update!(attrs)
  end

  DeliveryZone.find_or_initialize_by(company: company, slug: "centro").update!(
    name: "Centro",
    delivery_fee_cents: 500,
    minimum_order_cents: 0,
    estimated_minutes: 40,
    is_active: true,
    match_priority: 1,
    aliases: []
  )

  Category.find_or_initialize_by(company: company, slug: "combos").update!(
    name: "Combos",
    sort_order: 0,
    is_active: true
  )

  Product.find_or_initialize_by(company: company, slug: "combo-principal").update!(
    name: "Combo Principal",
    description: "Produto inicial para validar loja, pedidos, PDV e mesas.",
    category: Category.find_by!(company: company, slug: "combos"),
    price_cents: 5500,
    cost_price_cents: 0,
    is_active: true,
    is_featured: true,
    sort_order: 0
  )

  DiningTable.find_or_initialize_by(company: company, number: "1").update!(
    seats: 4,
    status: "available",
    qr_token: SecureRandom.urlsafe_base64(16)
  )

  WhatsappTemplate.sync_defaults_for!(company, force_text: true, force_enabled: true)

  puts "Seed loja unica concluido."
  puts "Loja: #{company.name} (#{company.slug})"
  puts "Admin: #{admin.email}"
  exit
end

plans = [
  {
    name: "Essencial",
    slug: "essencial",
    price_cents: 30_000,
    billing_cycle: "monthly",
    description: "Plano inicial para operacoes essenciais.",
    features_json: ["Painel da loja", "WhatsApp manual", "Pedidos online"]
  },
  {
    name: "Profissional",
    slug: "profissional",
    price_cents: 50_000,
    billing_cycle: "monthly",
    description: "Plano completo para operacoes em crescimento.",
    features_json: ["Painel da loja", "WhatsApp", "Relatorios", "Motoboy"]
  },
  {
    name: "Premium IA",
    slug: "premium_ia",
    price_cents: 0,
    billing_cycle: "monthly",
    description: "Plano sob consulta com recursos avancados de IA.",
    features_json: ["IA", "Automacoes avancadas", "Suporte prioritario"]
  }
]

plans.each do |attributes|
  plan = Plan.find_or_initialize_by(slug: attributes[:slug])
  plan.update!(attributes.merge(status: "active"))
end

master_email = ENV.fetch("REPLYMESH_MASTER_EMAIL", "admin@replymesh.cloud")
master_password = ENV.fetch("REPLYMESH_MASTER_PASSWORD", "admin123456")

master = User.find_or_initialize_by(email: master_email)
master.update!(
  name: "Admin Master",
  password: master_password,
  global_role: "super_admin",
  status: "active"
)

puts "Seed concluido: #{Plan.count} planos, master #{master.email}."

all_master_permissions = MasterRole::PERMISSION_KEYS.index_with(true)
master_roles = {
  "super_admin" => ["Super Admin", "Acesso total ao painel master.", all_master_permissions],
  "administrator" => ["Administrador", "Gerencia a operacao administrativa da Replymesh.", all_master_permissions.except("users.permissions")],
  "support" => ["Suporte", "Atende tickets e consulta empresas e auditoria.", {
    "companies.view" => true, "tickets.view" => true, "tickets.reply" => true,
    "tickets.status" => true, "logs.audit" => true, "view_audit_logs" => true
  }],
  "finance" => ["Financeiro", "Gerencia assinaturas, planos e pagamentos.", {
    "companies.view" => true, "finance.subscriptions" => true,
    "finance.change_plan" => true, "finance.payments" => true
  }],
  "commercial" => ["Comercial", "Cadastra e acompanha empresas.", {
    "companies.view" => true, "companies.create" => true, "companies.edit" => true
  }],
  "developer" => ["Desenvolvedor", "Consulta logs e administra configuracoes tecnicas.", {
    "companies.view" => true, "logs.audit" => true, "view_audit_logs" => true, "settings.ai" => true,
    "settings.brand" => true, "settings.updates" => true
  }]
}

master_roles.each do |key, (name, description, permissions)|
  role = MasterRole.find_or_initialize_by(key: key)
  role.update!(name: name, description: description, permissions: permissions, status: "active")
end

master.update!(master_role: MasterRole.find_by!(key: "super_admin"))
MasterBrandSetting.current
puts "Funcoes master disponiveis: #{MasterRole.count}."

Company.find_each do |company|
  WhatsappTemplate.sync_defaults_for!(company, force_text: true, force_enabled: true)
end

puts "Templates WhatsApp padrao disponiveis para onboarding: #{WhatsappTemplate::DEFAULT_TEMPLATES.size}."

system_updates = [
  ["v1.5.13", "Carina Premium", "A assistente da Replymesh ganhou respostas naturais, memoria de conversa e uma base de conhecimento completa.", "news"],
  ["v1.5.12", "IA da plataforma", "A configuracao da Carina foi centralizada com seguranca no painel master.", "improvement"],
  ["v1.5.11", "Mercado Pago Pix", "Fluxo Pix automatico com QR Code, confirmacao e expiracao de pagamentos.", "news"],
  ["v1.5.10", "Notificacoes", "Alertas operacionais e notificacoes da loja integrados ao painel.", "improvement"],
  ["v1.5.9", "Templates visuais", "Identidade visual e templates publicos configuraveis por empresa.", "news"],
  ["v1.5.6", "Mesas QR", "Mesas, QR Code e pedidos vinculados ao atendimento local.", "news"],
  ["v1.5.5", "Suporte, Caixa e Estoque", "Tickets, operacao de caixa e controle de estoque conectados ao Rails.", "improvement"]
]

system_updates.each_with_index do |(version, title, description, update_type), index|
  update = SystemUpdate.find_or_initialize_by(version: version)
  update.update!(
    title: "Fase #{version.delete_prefix('v')} - #{title}",
    short_description: description,
    content: "#{description}\n\nEsta entrega faz parte da evolucao local da plataforma Replymesh e esta disponivel para todas as lojas.",
    update_type: update_type,
    status: "published",
    audience_type: "all",
    is_featured: index.zero?,
    published_at: Time.current - index.days,
    icon: update_type == "news" ? "Sparkles" : "Wrench",
    color: update_type == "news" ? "#8b5cf6" : "#3b82f6"
  )
  SystemUpdatePublicationService.call(update)
end

puts "Atualizacoes do sistema disponiveis: #{SystemUpdate.count}."
