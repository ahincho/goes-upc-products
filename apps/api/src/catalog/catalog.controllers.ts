import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  ParseIntPipe,
  Post,
  Put,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import type { AuthUser } from '../common/app-request.js';
import { CatalogPolicy } from './catalog.policies.js';
import { CatalogService, type CategoryView, type ProductView, type SubcategoryView } from './catalog.service.js';
import { ProductInputDto } from './dto/product-input.dto.js';

/** Un id que no es entero no puede existir: se responde 404, igual que un id inexistente (HU-02 CA3). */
const productId = new ParseIntPipe({ exceptionFactory: () => new NotFoundException('El producto no existe') });

/** Consulta de solo lectura para las listas del formulario (CU-09). */
@Controller('categories')
@Can(CatalogPolicy, 'view')
export class CategoriesController {
  constructor(private readonly catalog: CatalogService) {}

  @Get()
  list(): Promise<CategoryView[]> {
    return this.catalog.listCategories();
  }

  @Get(':categoryCode/subcategories')
  subcategories(@Param('categoryCode') categoryCode: string): Promise<SubcategoryView[]> {
    return this.catalog.listSubcategories(categoryCode);
  }
}

/** CRUD de productos (HU-02). Leer: cualquier usuario autenticado. Escribir: solo admin (403 al manager). */
@Controller('products')
export class ProductsController {
  constructor(private readonly catalog: CatalogService) {}

  @Get()
  @Can(CatalogPolicy, 'view')
  list(): Promise<ProductView[]> {
    return this.catalog.listProducts();
  }

  @Get(':id')
  @Can(CatalogPolicy, 'view')
  get(@Param('id', productId) id: number): Promise<ProductView> {
    return this.catalog.getProduct(id);
  }

  @Post()
  @Can(CatalogPolicy, 'manage')
  create(@Body() input: ProductInputDto, @CurrentUser() user: AuthUser): Promise<ProductView> {
    return this.catalog.createProduct(input, user);
  }

  @Put(':id')
  @Can(CatalogPolicy, 'manage')
  update(@Param('id', productId) id: number, @Body() input: ProductInputDto, @CurrentUser() user: AuthUser): Promise<ProductView> {
    return this.catalog.updateProduct(id, input, user);
  }

  /** `DELETE` y no `GET /products/:id/delete`: un GET que borra lo dispara un enlace o un prefetch (SEC-07). */
  @Delete(':id')
  @Can(CatalogPolicy, 'manage')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', productId) id: number): Promise<void> {
    return this.catalog.deleteProduct(id);
  }
}
