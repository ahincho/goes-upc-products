import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  type Relation,
} from 'typeorm';
import { Subcategory } from './subcategory.entity.js';

@Entity({ name: 'products' })
@Unique('uq_products_upc_code', ['upcCode'])
@Check('ck_products_upc_code_format', `upc_code ~ '^[0-9]{12}$'`)
@Index('ix_products_subcategory_id', ['subcategoryId'])
export class Product {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS' })
  id: number;

  /** `Id` del CSV de origen. Solo referencia: no es único (CSV-03) y es nulo en los productos creados por la API. */
  @Column({ name: 'source_id', type: 'integer', nullable: true })
  sourceId: number | null;

  /** UPC-A de 12 dígitos como texto: un número perdería los ceros a la izquierda (DB-01). */
  @Column({ name: 'upc_code', type: 'char', length: 12 })
  upcCode: string;

  /** Opcional: el PDF no la declara obligatoria (CSV-13). */
  @Column({ name: 'upc_description', type: 'varchar', length: 255, nullable: true })
  upcDescription: string | null;

  /** La categoría se deriva de la subcategoría; no se guarda repetida (DB-03). */
  @Column({ name: 'subcategory_id', type: 'integer' })
  subcategoryId: number;

  @ManyToOne(() => Subcategory, (subcategory) => subcategory.products, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'subcategory_id', foreignKeyConstraintName: 'fk_products_subcategory' })
  subcategory: Relation<Subcategory>;

  @Column({ name: 'created_at', type: 'timestamptz', default: () => 'now()' })
  createdAt: Date;

  @Column({ name: 'updated_at', type: 'timestamptz', default: () => 'now()' })
  updatedAt: Date;

  /** Texto y no llave foránea: los usuarios del CSV no existen en el sistema (DB-04). */
  @Column({ name: 'created_by', type: 'varchar', length: 100 })
  createdBy: string;

  @Column({ name: 'updated_by', type: 'varchar', length: 100 })
  updatedBy: string;
}
