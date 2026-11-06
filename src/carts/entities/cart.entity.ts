import { IsString } from "class-validator";
import { Entity, ManyToMany, PrimaryGeneratedColumn } from "typeorm";

@Entity('carts')
export class Cart {

@PrimaryGeneratedColumn('uuid')
@IsString()
id: string;

@ManyToMany()
}
