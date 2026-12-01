import { Check, Column, Entity, OneToMany, PrimaryGeneratedColumn, Unique, type Relation } from 'typeorm';
import { Subcategory } from './subcategory.entity.js';

@Entity({ name: 'categories' })
@Unique('uq_categories_code', ['code'])
@Check('ck_categories_code_format', `code ~ '^[A-Z0-9]+$'`)
export class Category {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS' })
  id: number;

  /** Código de negocio en mayúsculas, por ejemplo `BEB`. */
  @Column({ type: 'varchar', length: 20 })
  code: string;

  /** El CSV no trae nombres (DB-02): la columna existe y puede quedar vacía. */
  @Column({ type: 'varchar', length: 100, nullable: true })
  name: string | null;

  @OneToMany(() => Subcategory, (subcategory) => subcategory.category)
  subcategories: Relation<Subcategory[]>;
}
