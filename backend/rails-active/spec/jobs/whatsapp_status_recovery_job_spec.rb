require "rails_helper"

RSpec.describe WhatsappStatusRecoveryJob do
  let!(:company) { create_company(slug: "whatsapp-recovery-test") }
  let!(:order) { create_order(company: company) }

  it "replays skipped operational notifications without duplicating them" do
    WhatsappTemplate.create!(
      company: company, template_key: "pedido_aceito",
      title: "Aceito", message: "Pedido aceito", enabled: true
    )
    instance = WhatsappInstance.create!(
      company: company,
      instance_name: "replymesh_whatsapp_recovery_test",
      instance_token: "instance-token",
      provider: "evolution_go",
      status: "connected"
    )
    WhatsappLog.create!(
      company: company,
      level: "info",
      message: "WhatsApp status skipped",
      metadata_json: {
        "order_id" => order.id,
        "status" => "accepted",
        "template_key" => "pedido_aceito",
        "skipped_reason" => "instancia nao conectada"
      }
    )
    client = instance_double(EvolutionGoClient, send_text: { success: true, mode: "test" })
    allow(EvolutionGoClient).to receive(:new).and_return(client)

    described_class.perform_now(instance.id)
    described_class.perform_now(instance.id)

    expect(client).to have_received(:send_text).once
    expect(
      WhatsappLog.where(company: company, level: "ok")
        .where("metadata_json ->> 'order_id' = ?", order.id.to_s)
    ).to have_one_record
  end
end
