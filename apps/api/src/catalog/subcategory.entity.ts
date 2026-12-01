import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
  type Relation,
} from 'typeorm';
import { Category } from './category.entity.js';
import { Product } from './product.entity.js';

@Entity({ name: 'subcategories' })
@Unique('uq_subcategories_code', ['code'])
@Check('ck_subcategories_code_format', `code ~ '^[A-Z0-9]+-[A-Z0-9]+$'`)
@Index('ix_subcategories_category_id', ['categoryId'])
export class Subcategory {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS' })
  id: number;

  /** Código de negocio en mayúsculas, por ejemplo `BEB-AGU`. */
  @Column({ type: 'varchar', length: 30 })
  code: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  name: string | null;

  @Column({ name: 'category_id', type: 'integer' })
  categoryId: number;

  @ManyToOne(() => Category, (category) => category.subcategories, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'category_id', foreignKeyConstraintName: 'fk_subcategories_category' })
  category: Relation<Category>;

  @OneToMany(() => Product, (product) => product.subcategory)
  products: Relation<Product[]>;
}
