import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import type { AuthUser } from '../common/app-request.js';
import { formatUtc } from '../common/utc-date.js';
import { Category } from './category.entity.js';
import type { ProductInputDto } from './dto/product-input.dto.js';
import { Product } from './product.entity.js';
import { Subcategory } from './subcategory.entity.js';

/** Producto tal como lo expone la API (ADR-11), con fechas `YYYY-MM-DDTHH:mm:ssZ`. */
export interface ProductView {
  id: number;
  upcCode: string;
  upcDescription: string | null;
  categoryCode: string;
  categoryName: string | null;
  subCategoryCode: string;
  dateAdded: string;
  updatedDate: string;
  addedBy: string;
  modifiedBy: string;
}

export interface CategoryView {
  code: string;
  name: string | null;
}

export interface SubcategoryView {
  code: string;
  name: string | null;
  categoryCode: string;
}

const PRODUCT_NOT_FOUND = 'El producto no existe';

function toView(product: Product): ProductView {
  const { subcategory } = product;
  return {
    id: product.id,
    upcCode: product.upcCode,
    upcDescription: product.upcDescription,
    categoryCode: subcategory.category.code,
    categoryName: subcategory.category.name,
    subCategoryCode: subcategory.code,
    dateAdded: formatUtc(product.createdAt),
    updatedDate: formatUtc(product.updatedAt),
    addedBy: product.createdBy,
    modifiedBy: product.updatedBy,
  };
}

/** Un 400 con el detalle del campo, en el mismo formato que la validación de los DTO (API-06). */
function fieldError(field: string, message: string): BadRequestException {
  return new BadRequestException({ message: 'Datos inválidos', details: [{ field, message }] });
}

@Injectable()
export class CatalogService {
  constructor(
    @InjectRepository(Product) private readonly products: Repository<Product>,
    @InjectRepository(Subcategory) private readonly subcategories: Repository<Subcategory>,
    @InjectRepository(Category) private readonly categories: Repository<Category>,
  ) {}

  listCategories(): Promise<CategoryView[]> {
    return this.categories.find({ order: { code: 'ASC' } }).then((rows) => rows.map(({ code, name }) => ({ code, name })));
  }

  async listSubcategories(categoryCode: string): Promise<SubcategoryView[]> {
    const category = await this.categories.findOne({ where: { code: categoryCode.toUpperCase() } });
    if (!category) throw new NotFoundException('La categoría no existe');
    const rows = await this.subcategories.find({ where: { categoryId: category.id }, order: { code: 'ASC' } });
    return rows.map(({ code, name }) => ({ code, name, categoryCode: category.code }));
  }

  async listProducts(): Promise<ProductView[]> {
    const rows = await this.products.find({
      relations: { subcategory: { category: true } },
      order: { id: 'ASC' },
    });
    return rows.map(toView);
  }

  async getProduct(id: number): Promise<ProductView> {
    return toView(await this.findProduct(id));
  }

  async createProduct(input: ProductInputDto, user: AuthUser): Promise<ProductView> {
    const subcategory = await this.resolveSubcategory(input.categoryCode, input.subCategoryCode);
    const now = new Date();
    const saved = await this.products.save(
      this.products.create({
        upcCode: input.upcCode,
        upcDescription: input.upcDescription || null,
        subcategoryId: subcategory.id,
        createdAt: now,
        updatedAt: now,
        createdBy: user.username,
        updatedBy: user.username,
      }),
    );
    return this.getProduct(saved.id);
  }

  /** Reemplazo completo. El UPC se puede cambiar (CU-07); si ya lo usa otro producto, 409. */
  async updateProduct(id: number, input: ProductInputDto, user: AuthUser): Promise<ProductView> {
    const product = await this.findProduct(id);
    const subcategory = await this.resolveSubcategory(input.categoryCode, input.subCategoryCode);
    await this.products.update(product.id, {
      upcCode: input.upcCode,
      upcDescription: input.upcDescription || null,
      subcategoryId: subcategory.id,
      updatedAt: new Date(),
      updatedBy: user.username,
    });
    return this.getProduct(product.id);
  }

  async deleteProduct(id: number): Promise<void> {
    const product = await this.findProduct(id);
    await this.products.delete(product.id);
  }

  private async findProduct(id: number): Promise<Product> {
    const product = await this.products.findOne({ where: { id }, relations: { subcategory: { category: true } } });
    if (!product) throw new NotFoundException(PRODUCT_NOT_FOUND);
    return product;
  }

  /** La subcategoría debe existir y pertenecer a la categoría indicada (PDF §6, DB-03). */
  private async resolveSubcategory(categoryCode: string, subCategoryCode: string): Promise<Subcategory> {
    const category = await this.categories.findOne({ where: { code: categoryCode } });
    if (!category) throw fieldError('categoryCode', `La categoría ${categoryCode} no existe`);
    const subcategory = await this.subcategories.findOne({ where: { code: subCategoryCode } });
    if (!subcategory) throw fieldError('subCategoryCode', `La subcategoría ${subCategoryCode} no existe`);
    if (subcategory.categoryId !== category.id) {
      throw fieldError('subCategoryCode', `La subcategoría ${subCategoryCode} no pertenece a la categoría ${categoryCode}`);
    }
    return subcategory;
  }
}
