import { Controller, Get, Post, Body, Param } from '@nestjs/common';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
    constructor(private readonly usersService: UsersService) { }

    @Get()
    findAll() {
        return this.usersService.findAll();
    }

    @Post('register')
    async register(@Body() body: any) {
        return this.usersService.register(body.username, body.password);
    }

    @Post('login')
    async login(@Body() body: any) {
        const user = await this.usersService.login(body.username, body.password);
        if (!user) {
            throw new Error('Invalid credentials');
        }
        return user;
    }

    @Post()
    create(@Body('username') username: string) {
        return this.usersService.findOrCreate(username);
    }
}
