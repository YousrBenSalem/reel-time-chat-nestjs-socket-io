import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common';
import { RoomsService } from './rooms.service';

@Controller('rooms')
export class RoomsController {
    constructor(private readonly roomsService: RoomsService) { }

    @Post()
    create(@Body() createRoomDto: { name: string; type: 'DIRECT' | 'GROUP'; participantIds: number[] }) {
        return this.roomsService.create(createRoomDto.name, createRoomDto.type, createRoomDto.participantIds);
    }

    @Get()
    findByUser(@Query('userId') userId: number) {
        return this.roomsService.findByUser(userId);
    }
}
