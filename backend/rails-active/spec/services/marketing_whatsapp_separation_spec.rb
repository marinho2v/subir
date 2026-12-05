require "rails_helper"

RSpec.describe "marketing WhatsApp separation" do
  let!(:company) { create_company(slug: "marketing-separation") }

  it "keeps the existing instance primary and prefers a connected marketing instance" do
    primary = WhatsappInstance.create!(company: company, instance_name: "primary", instance_token: "p", status: "connected", provider: "evolution_go")
    expect(WhatsappInstance.primary_for_company(company)).to eq(primary)

    marketing = WhatsappInstance.create!(company: company, instance_name: "marketing", instance_token: "m", status: "connected", provider: "evolution_go", purpose: "marketing")
    expect(WhatsappInstance.marketing_for_company(company)).to eq(marketing)
  end

  it "does not send to a customer who opted out" do
    customer = create_customer(company, phone: "21959099803")
    customer.update!(marketing_opted_out_at: Time.current)
    instance = WhatsappInstance.create!(company: company, instance_name: "marketing", instance_token: "m", status: "connected", provider: "evolution_go", purpose: "marketing")
    allow(EvolutionGoClient).to receive(:new)

    expect {
      MarketingMessageService.send!(company: company, phone: customer.phone, message: "oferta", customer: customer)
    }.to raise_error(ArgumentError, "Cliente optou por nao receber marketing")
    expect(EvolutionGoClient).not_to have_received(:new)
    expect(instance).to be_persisted
  end
end
