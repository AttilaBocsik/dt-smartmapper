import { Injectable } from '@angular/core';
import { AsyncResponse } from '../models/async-response.model'
import * as  io from 'socket.io-client'
import { config } from '../config'

@Injectable()
export class SocketHandlerService {

  public socket : any = {}
  constructor()
  {

  }

  async connect(sessionId:string) : Promise<boolean>
  {
    return new Promise<boolean>( async (resolve:Function, reject:Function) => {
      try {
        this.socket = io.connect('https://'+config.SMARTMAPPER_BACKEND_HOST+':'+config.SMARTMAPPER_BACKEND_PORT, {  secure: true, transports: ['websocket'], rejectUnauthorized: false})
        this.socket.on('connect', () => {
        //  console.log('socket connected')
          this.socket.emit('authorization', sessionId)
        })

        this.socket.on('disconnect', () => {
        //  console.log('socket disconnected')
          //socket.emit('authorization', 'aa')
        })

        this.socket.on('sesscheck', (data: boolean) => {
      //    console.log('sesscheck: ', data)
        })

        this.socket.on('clientEventError', (errorData:any) => {
          console.error('SOCKET ERROR:', errorData)
        })
      } catch(ex) {
        //TODO: Log service integration
      }
    })
  }

}
