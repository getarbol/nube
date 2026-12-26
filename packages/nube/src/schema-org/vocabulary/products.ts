// Written by scripts/generate-schema-org.ts from schema.org 30.1. Edit the script, not this file.

import { entity } from '../entity';
import type { EntitySchema, Typed } from '../entity';
import {
  busOrCoachFields,
  carFields,
  individualProductFields,
  productFields,
  productCollectionFields,
  productGroupFields,
  productModelFields,
  someProductsFields,
  vehicleFields,
} from './fields';
import type {
  BusOrCoachFields,
  CarFields,
  IndividualProductFields,
  ProductFields,
  ProductCollectionFields,
  ProductGroupFields,
  ProductModelFields,
  SomeProductsFields,
  VehicleFields,
} from './fields';

/** A bus or coach, as [schema.org](https://schema.org/BusOrCoach) has it. */
export type BusOrCoach = Typed<'BusOrCoach'> & BusOrCoachFields;
/** A bus or coach, as [schema.org](https://schema.org/BusOrCoach) has it. */
export const BusOrCoach: EntitySchema<BusOrCoach> = entity('BusOrCoach', busOrCoachFields);

/** A car, as [schema.org](https://schema.org/Car) has it. */
export type Car = Typed<'Car'> & CarFields;
/** A car, as [schema.org](https://schema.org/Car) has it. */
export const Car: EntitySchema<Car> = entity('Car', carFields);

/** An individual product, as [schema.org](https://schema.org/IndividualProduct) has it. */
export type IndividualProduct = Typed<'IndividualProduct'> & IndividualProductFields;
/** An individual product, as [schema.org](https://schema.org/IndividualProduct) has it. */
export const IndividualProduct: EntitySchema<IndividualProduct> = entity(
  'IndividualProduct',
  individualProductFields
);

/** A motorcycle, as [schema.org](https://schema.org/Motorcycle) has it. */
export type Motorcycle = Typed<'Motorcycle'> & VehicleFields;
/** A motorcycle, as [schema.org](https://schema.org/Motorcycle) has it. */
export const Motorcycle: EntitySchema<Motorcycle> = entity('Motorcycle', vehicleFields);

/** A motorized bicycle, as [schema.org](https://schema.org/MotorizedBicycle) has it. */
export type MotorizedBicycle = Typed<'MotorizedBicycle'> & VehicleFields;
/** A motorized bicycle, as [schema.org](https://schema.org/MotorizedBicycle) has it. */
export const MotorizedBicycle: EntitySchema<MotorizedBicycle> = entity('MotorizedBicycle', vehicleFields);

/** A product, as [schema.org](https://schema.org/Product) has it. */
export type Product = Typed<'Product'> & ProductFields;
/** A product, as [schema.org](https://schema.org/Product) has it. */
export const Product: EntitySchema<Product> = entity('Product', productFields);

/** A product collection, as [schema.org](https://schema.org/ProductCollection) has it. */
export type ProductCollection = Typed<'ProductCollection'> & ProductCollectionFields;
/** A product collection, as [schema.org](https://schema.org/ProductCollection) has it. */
export const ProductCollection: EntitySchema<ProductCollection> = entity(
  'ProductCollection',
  productCollectionFields
);

/** A product group, as [schema.org](https://schema.org/ProductGroup) has it. */
export type ProductGroup = Typed<'ProductGroup'> & ProductGroupFields;
/** A product group, as [schema.org](https://schema.org/ProductGroup) has it. */
export const ProductGroup: EntitySchema<ProductGroup> = entity('ProductGroup', productGroupFields);

/** A product model, as [schema.org](https://schema.org/ProductModel) has it. */
export type ProductModel = Typed<'ProductModel'> & ProductModelFields;
/** A product model, as [schema.org](https://schema.org/ProductModel) has it. */
export const ProductModel: EntitySchema<ProductModel> = entity('ProductModel', productModelFields);

/** A some products, as [schema.org](https://schema.org/SomeProducts) has it. */
export type SomeProducts = Typed<'SomeProducts'> & SomeProductsFields;
/** A some products, as [schema.org](https://schema.org/SomeProducts) has it. */
export const SomeProducts: EntitySchema<SomeProducts> = entity('SomeProducts', someProductsFields);

/** A vehicle, as [schema.org](https://schema.org/Vehicle) has it. */
export type Vehicle = Typed<'Vehicle'> & VehicleFields;
/** A vehicle, as [schema.org](https://schema.org/Vehicle) has it. */
export const Vehicle: EntitySchema<Vehicle> = entity('Vehicle', vehicleFields);
