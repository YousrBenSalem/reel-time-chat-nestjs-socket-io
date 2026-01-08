import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common';
import { MessagesService } from './messages.service';

@Controller('messages')
export class MessagesController {
    constructor(private readonly messagesService: MessagesService) { }

    @Get(':roomId')
    findByRoom(@Param('roomId') roomId: number) {
        return this.messagesService.findByRoom(roomId);
    }
}
