import { Injectable } from '@angular/core';
import { MapInputService } from '../../services/map/map-input.service'
import { AttributeInput } from '../../classes/attribute-input.class'
import { LayerList } from '../../classes/layer-list.class'
import { AttributeInputPage } from '../../pages/attribute-input/attribute-input'

@Injectable()
export class MeasurementService {

  public isMeasurementOn : boolean = false
  public selectedLayerClientId : string = '-1'
  public forward : number = 0
  public side : number = 0
  public minDistance : number = 5
  public minTime : number = 1000

  private shift : number = 0
  private degree: number = 0

  public isPlayOn : boolean= false

  constructor(private mapInputService:MapInputService,
    private layerList:LayerList,
    private attributeInput:AttributeInput)
  {

  }

  public startMeasurement()
  {
    if(this.selectedLayerClientId != '-1')
    {
      this.layerList.setActive(this.selectedLayerClientId)

      if(this.forward != 0 && this.side != 0)
      {
        /* calc distance*/
        this.shift = Math.sqrt(this.forward*this.forward+this.side*this.side)

        let degreeRads = Math.atan(Math.abs(this.forward) / Math.abs(this.side))
        this.degree = (degreeRads*180)/3.141592654
        console.log('deg:', this.degree)

        if(this.side > 0 && this.forward > 0) this.degree = this.degree
        if(this.side < 0 && this.forward > 0) this.degree = this.degree-90
        if(this.side < 0 && this.forward < 0) this.degree = this.degree+180
        if(this.side > 0 && this.forward < 0) this.degree = this.degree*-1
      }

      if(this.forward == 0 && this.side != 0) {
        if( this.side > 0) this.degree = 90
        if( this.side < 0) this.degree = 270
        this.shift = Math.abs(this.side)
      }

      if(this.forward != 0 && this.side == 0) {
        if( this.forward > 0) this.degree = 0
        if( this.forward < 0) this.degree = 180
        this.shift =  Math.abs(this.forward)
      }

      console.log('corr deg:', this.degree)

      let startRes = this.mapInputService.startAutoInput(this.minDistance, this.degree, this.shift, this.minTime)
      if(startRes.success)
      {
        this.attributeInput.processAttributeSchema(this.layerList.getActive().attributeSchema, [], false)
        this.attributeInput.feature = {
          properties:{
            clientId:''
          }
        }
        this.isPlayOn = true
      /*} else {
        if(startRes.message == 'noPosition') this.showErrorDialog('Nincs pozíció, sikertelen mérés.')
        else this.showErrorDialog('Mérés sikertelen!')*/
      }
    } else {
      //this.showErrorDialog('Nincs kiválasztott réteg!')
    }
  }

  pauseMeasurement()
  {
    this.mapInputService.pauseAutoInput()
    this.isPlayOn = false
  }

  prepareAttrInput()
  {
    this.mapInputService.pauseAutoInput()
    this.isPlayOn = false
  }

  removeLastPointFromInput()
  {
    this.mapInputService.removeLastPointFromInput()
  }

  cancelMeasurement()
  {
    this.mapInputService.cancelInput()
    this.isMeasurementOn = false
    this.isPlayOn = false
  }
}
