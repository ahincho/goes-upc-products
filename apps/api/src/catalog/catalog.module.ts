import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CategoriesController, ProductsController } from './catalog.controllers.js';
import { CatalogPolicy } from './catalog.policies.js';
import { CatalogService } from './catalog.service.js';
import { Category } from './category.entity.js';
import { Product } from './product.entity.js';
import { Subcategory } from './subcategory.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Category, Subcategory, Product])],
  controllers: [CategoriesController, ProductsController],
  providers: [CatalogService, CatalogPolicy],
})
export class CatalogModule {}
