#pragma once

#include "CoreMinimal.h"
#include "Engine/DataTable.h"
#include "VolyaData.generated.h"

// One struct per CSV in Data/. Property names must equal the CSV column names.
// Combat ranges (the ...M columns) are metres of the web demo, whose people are about 2.3 m tall: retune them for 1.8 m.

USTRUCT(BlueprintType)
struct FVolyaPlaceRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly) FVector Location = FVector::ZeroVector;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float RadiusCm = 0.f;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float Yaw = 0.f;
};

USTRUCT(BlueprintType)
struct FVolyaSpawnRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly) FString Kind;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FString Who;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FString Job;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FVector Location = FVector::ZeroVector;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float Yaw = 0.f;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float MaxHP = 0.f;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) bool bHostile = false;
};

USTRUCT(BlueprintType)
struct FVolyaSplinePointRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly) FString Spline;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) int32 PointIndex = 0;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FVector Location = FVector::ZeroVector;
};

USTRUCT(BlueprintType)
struct FVolyaWeaponRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly) FText DisplayName;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float LightDuration = 0.f;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float HeavyDuration = 0.f;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float DamageMul = 0.f;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float PostureMul = 0.f;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float LightStamina = 0.f;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float HeavyStamina = 0.f;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float ReachM = 0.f;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float ArcHalfRad = 0.f;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) bool bShieldBreak = false;
};

USTRUCT(BlueprintType)
struct FVolyaStanceRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly) FText DisplayName;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float DamageMul = 0.f;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float PostureMul = 0.f;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float StaminaRegenMul = 0.f;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float ParryWindowMul = 0.f;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float BlockCostMul = 0.f;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float MoveMul = 0.f;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float AttackTimeMul = 0.f;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float AttackStaminaMul = 0.f;
};

USTRUCT(BlueprintType)
struct FVolyaEnemyAttackRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly) FString AttackSet;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FString Attack;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FString Cue;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FString CueColor;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float WindupS = 0.f;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float ComboNextS = 0.f;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float RecoveryS = 0.f;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float Damage = 0.f;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float RangeM = 0.f;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float ArcHalfRad = 0.f;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float PushM = 0.f;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) bool bUnblockable = false;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) bool bJumpable = false;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) bool bGrab = false;
};

USTRUCT(BlueprintType)
struct FVolyaDuelRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly) FString Opponent;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FText Title;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FString AttackSet;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FString Weapon;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) int32 HP = 0;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float DamageMul = 0.f;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) bool bLethal = false;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) bool bShield = false;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) bool bRingOut = false;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float PoiseMul = 0.f;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float Speed1 = 0.f;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float Speed2 = 0.f;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float Speed3 = 0.f;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float Distance1 = 0.f;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float Distance2 = 0.f;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float Distance3 = 0.f;
};

USTRUCT(BlueprintType)
struct FVolyaDuelMoveRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly) FString Duel;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) int32 Phase = 0;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FString Attack;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) float Weight = 0.f;
};

USTRUCT(BlueprintType)
struct FVolyaMovementRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly) float Value = 0.f;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FString Unit;
};

USTRUCT(BlueprintType)
struct FVolyaLoreTopicRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly) FString Keeper;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FString Topic;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FString Keys;
	UPROPERTY(EditAnywhere, BlueprintReadOnly) FString Source;
};
