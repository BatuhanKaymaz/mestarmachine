import { Transform, Type } from 'class-transformer';
import { Allow, ArrayMaxSize, IsArray, IsBoolean, IsIn, IsInt, IsNotEmpty, IsObject, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, MinLength, ValidateNested } from 'class-validator';

const trim = () => Transform(({ value }) => (typeof value === 'string' ? value.trim() : value));
const Text = (max: number) => (target: object, key: string) => {
  [trim(), IsOptional(), IsString(), MaxLength(max)].forEach((d) => d(target, key));
};

export class TextDto {
  @Text(200) name?: string;
  @Text(200) slug?: string;
  @Text(500) summary?: string;
  @Text(5000) description?: string;
  @Text(200) seoTitle?: string;
  @Text(300) seoDescription?: string;
}
class TranslationsDto {
  @IsObject() @ValidateNested() @Type(() => TextDto) tr: TextDto;
  @IsOptional() @ValidateNested() @Type(() => TextDto) en?: TextDto;
}
class SpecTextDto {
  @Text(100) label?: string;
  @Text(200) value?: string;
}
class SpecDto {
  @Allow() id?: unknown;
  @Allow() sortOrder?: unknown;
  @IsObject() @ValidateNested() @Type(() => SpecTextDto) tr: SpecTextDto;
  @IsObject() @ValidateNested() @Type(() => SpecTextDto) en: SpecTextDto;
}
class SortedDto {
  @Allow() id?: unknown; // panel kaydı olduğu gibi geri gönderir; yok sayılır
  @IsOptional() @IsInt() @Min(0) @Max(9999) sortOrder?: number;
}
export class ProductDto extends SortedDto {
  @trim() @IsString() @IsNotEmpty() @MaxLength(40) code: string;
  @IsUUID() categoryId: string;
  @IsIn(['DRAFT', 'PUBLISHED']) status: 'DRAFT' | 'PUBLISHED';
  @IsBoolean() featured: boolean;
  @IsObject() @ValidateNested() @Type(() => TranslationsDto) translations: TranslationsDto;
  @IsArray() @ArrayMaxSize(50) @ValidateNested({ each: true }) @Type(() => SpecDto) specs: SpecDto[];
  @Allow() images?: unknown; // görseller ayrı uçlardan yönetilir
}
export class CategoryDto extends SortedDto {
  @IsObject() @ValidateNested() @Type(() => TranslationsDto) translations: TranslationsDto;
}
class AltDto {
  @Text(200) tr?: string;
  @Text(200) en?: string;
}
export class ImageDto {
  @IsObject() @ValidateNested() @Type(() => AltDto) alt: AltDto;
}
export class OrderDto {
  @IsArray() @ArrayMaxSize(20) @IsString({ each: true }) order: string[];
}
export class PasswordDto {
  @IsString() @MinLength(12) @MaxLength(200) password: string;
}
export class UserDto extends PasswordDto {
  @Text(100) name?: string;
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @Matches(/^[a-z0-9._-]{3,50}$/) username: string;
  @IsIn(['ADMIN', 'EDITOR']) role: 'ADMIN' | 'EDITOR';
}
export class ActiveDto {
  @IsBoolean() isActive: boolean;
}
