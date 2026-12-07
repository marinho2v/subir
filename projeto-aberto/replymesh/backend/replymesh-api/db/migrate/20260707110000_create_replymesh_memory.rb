# frozen_string_literal: true

class CreateReplymeshMemory < ActiveRecord::Migration[7.1]
  def change
    create_table :replymesh_memory do |t|
      t.references :company, null: false, foreign_key: true
      t.string :source, null: false
      t.string :memory_type, null: false
      t.string :title, null: false
      t.text :description
      t.integer :score
      t.string :priority
      t.integer :confidence
      t.string :status, null: false, default: "waiting"
      t.datetime :executed_at
      t.string :feedback
      t.text :result
      t.integer :success_score
      t.integer :impact_score
      t.jsonb :metadata, null: false, default: {}

      t.timestamps
    end

    add_index :replymesh_memory, %i[company_id source]
    add_index :replymesh_memory, %i[company_id memory_type]
    add_index :replymesh_memory, %i[company_id status]
    add_index :replymesh_memory, %i[company_id created_at]
    add_index :replymesh_memory, %i[company_id source memory_type title], name: "idx_replymesh_memory_dedup"
    add_index :replymesh_memory, :metadata, using: :gin
  end
end
