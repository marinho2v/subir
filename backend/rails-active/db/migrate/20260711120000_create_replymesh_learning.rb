# frozen_string_literal: true

class CreateReplymeshLearning < ActiveRecord::Migration[7.1]
  def change
    create_table :replymesh_learning do |t|
      t.references :company, null: false, foreign_key: true
      t.string :source, null: false
      t.string :pattern_type, null: false
      t.string :pattern_key, null: false
      t.integer :success_count, null: false, default: 0
      t.integer :failure_count, null: false, default: 0
      t.integer :ignore_count, null: false, default: 0
      t.integer :confidence_score, null: false, default: 0

      t.timestamps
    end

    add_index :replymesh_learning,
              %i[company_id source pattern_type pattern_key],
              unique: true,
              name: "idx_replymesh_learning_unique_pattern"
    add_index :replymesh_learning,
              %i[company_id confidence_score],
              name: "idx_replymesh_learning_company_confidence"
    add_index :replymesh_learning,
              %i[pattern_type pattern_key],
              name: "idx_replymesh_learning_global_pattern"
  end
end
