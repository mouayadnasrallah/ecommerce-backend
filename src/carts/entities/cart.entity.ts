import { CreateDateColumn, Entity, JoinColumn , OneToOne, PrimaryGeneratedColumn, UpdateDateColumn, OneToMany } from "typeorm";
import { User } from "../../users/entities/user.entity/user.entity";
import { CartItem } from "./cartItem.entity";

@Entity('carts')
export class Cart {

@PrimaryGeneratedColumn('uuid')
id: string;

@OneToOne(() => User, (user) => user.cart,{
    'nullable': false,
    'onDelete': 'CASCADE'})
@JoinColumn({name: 'user_id'})
user: User;

@OneToMany(() => CartItem, (cartItem) => cartItem.cart)
items: CartItem[];

@CreateDateColumn({name: 'created_at'})
createdAt: Date;

@UpdateDateColumn({name: 'updated_at'})
updatedAt: Date;

}
