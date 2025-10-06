import { Injectable } from '@angular/core';

@Injectable()
export class AttributeInput {

  private attributes : any = []
  private disableInput : boolean = true

  public feature : any /*geoJsonFeature*/ = {
    properties:{
      clientId:''
    }
  }

  constructor()
  {

  }

  public getInputAttrs()
  {
    let attrs :any = []
    for(let i = 0; i < this.attributes.length; i++)
    {
      attrs.push({
        value:this.attributes[i].value,
        schemaFieldUuid: this.attributes[i].schemaFieldUuid
      })
    }
    return attrs
  }

  public processAttributeSchema(attributeSchema:any, attrs:Array<any>, isInputDisabled:boolean)
  {

    this.attributes = []
    if(!(attrs instanceof Array))
    {
      this.fillEmpty(attributeSchema)
    } else {
      if(attrs.length > 0)
      {
        for(let i = 0; i < attributeSchema.fields.length; i++)
        {
          this.attributes.push ({
            name: attributeSchema.fields[i].name,
            schemaFieldUuid: attributeSchema.fields[i].uuid,
            value: attrs[i].value,
            restrictions: attributeSchema.fields[i].restrictions,
            dataType:attributeSchema.fields[i].dataType,
            inputType:attributeSchema.fields[i].inputType
          })
        }
      } else {
        this.fillEmpty(attributeSchema)
      }
    }
    this.disableInput = isInputDisabled
  }

  fillEmpty(attributeSchema:any)
  {
    for(let i = 0; i < attributeSchema.fields.length; i++)
    {
      this.attributes.push ({
        name: attributeSchema.fields[i].name,
        schemaFieldUuid: attributeSchema.fields[i].uuid,
        value: '',
        restrictions: attributeSchema.fields[i].restrictions,
        dataType:attributeSchema.fields[i].dataType,
        inputType:attributeSchema.fields[i].inputType
      })
    }
  }

  isAttributesValid() : {success: boolean, attribute:any, error:string}
  {
    for(let i = 0; i < this.attributes.length; i++)
    {
      if('min' in this.attributes[i].restrictions) if(this.attributes[i].value < this.attributes[i].restrictions.min.value) return {success:false, error:'attribute.value.tooSmall', attribute:this.attributes[i]}
      if('max' in this.attributes[i].restrictions) if(this.attributes[i].value > this.attributes[i].restrictions.max.value) return {success:false, error:'attribute.value.tooBig', attribute:this.attributes[i]}
      if('mustFill' in this.attributes[i].restrictions) if(this.attributes[i].value.length == 0 || this.attributes[i].value == '' || this.attributes[i].value == undefined) return {success:false, error:'attribute.value.notFilled', attribute:this.attributes[i]}
      if('minLength' in this.attributes[i].restrictions) if(this.attributes[i].value.length < this.attributes[i].restrictions.minLength.value) return {success:false, error:'attribute.value.tooShort', attribute:this.attributes[i]}
      if('maxLength' in this.attributes[i].restrictions) if(this.attributes[i].value.length > this.attributes[i].restrictions.maxLength.value) return {success:false, error:'attribute.value.tooLong', attribute:this.attributes[i]}
      if(this.attributes[i].dataType != typeof this.attributes[i].value) return {success:false, error:'attribute.value.typeError', attribute:this.attributes[i]}
    }
    return {success:true, error:'', attribute: {}}
  }
  getAttributes() {
    for(let i = 0; i < this.attributes.length; i++) if(!isNaN(this.attributes[i].value) && this.attributes[i].dataType == 'number' && this.attributes[i].value != '') this.attributes[i].value = Number(this.attributes[i].value)
    return this.attributes
  }

  isInputDisabled() { return this.disableInput }

  setAttributes(_attributes:any) { this.attributes = _attributes }
  setInputDisabled(_disabled:boolean) {  this.disableInput = _disabled}

}
