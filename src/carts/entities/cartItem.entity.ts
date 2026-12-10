import { Entity, Column, JoinColumn, ManyToOne, PrimaryGeneratedColumn, CreateDateColumn, Check, Unique } from "typeorm";
import { Cart } from "./cart.entity";
import { Product } from "../../products/entities/entities/product.entity";

@Check('CHK_cart_item_quantity_positive', '"quantity" >= 1')
@Unique('UQ_cart_item_cart_product', ['cart', 'product'])

@Entity('cart_items')
export class CartItem {

@PrimaryGeneratedColumn('uuid')
id: string;

@ManyToOne(() => Cart, (cart) => cart.items,{
    nullable: false,
    onDelete: 'CASCADE'
})
@JoinColumn({name: 'cart_id'})
cart: Cart;

@ManyToOne(() => Product, (product) => product.cartItems,{  
    nullable: false,
    onDelete: 'RESTRICT'
})
@JoinColumn({name: 'product_id'})
product: Product;


@Column({name: 'quantity', type: 'int', default: 1})
quantity: number;

@CreateDateColumn({name: 'added_at'})
addedAt: Date;

}